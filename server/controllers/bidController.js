const Requirement = require('../models/Requirement');
const Bid = require('../models/Bid');
const ProviderProfile = require('../models/ProviderProfile');
const Order = require('../models/Order');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');
const { notifyUser, getSocketIO } = require('../services/notificationService');
const { getAntiSnipeConfig, getCommissionPercent } = require('../services/settingsService');
const { logAudit } = require('../services/auditService');

exports.placeOrReviseBid = asyncHandler(async (req, res) => {
  const { requirementId } = req.params;
  const { amount, deliveryDays, message, lineItems, warranty } = req.body;

  const numericAmount = Number(amount);
  const numericDays = Number(deliveryDays);

  if (!numericAmount || numericAmount <= 0) {
    throw new ApiError(400, 'Bid amount must be greater than 0.');
  }
  if (!numericDays || numericDays <= 0) {
    throw new ApiError(400, 'Delivery timeline must be at least 1 day.');
  }

  // Verify provider profile status
  const providerProfile = await ProviderProfile.findOne({ user: req.user._id });
  if (!providerProfile || providerProfile.verificationStatus !== 'verified') {
    throw new ApiError(
      403,
      'Only verified service providers can submit quotations. Your verification status is currently: ' +
        (providerProfile?.verificationStatus || 'unregistered')
    );
  }

  const requirement = await Requirement.findById(requirementId);
  if (!requirement) {
    throw new ApiError(404, 'Requirement not found.');
  }

  if (requirement.customer.toString() === req.user._id.toString()) {
    throw new ApiError(403, 'You cannot bid on your own requirement.');
  }

  if (!['open', 'closing_soon'].includes(requirement.status)) {
    throw new ApiError(400, `Auction is not open for bidding (status: ${requirement.status}).`);
  }

  if (new Date(requirement.endsAt).getTime() <= Date.now()) {
    throw new ApiError(400, 'This auction has already ended.');
  }

  let parsedLineItems = [];
  if (lineItems) {
    try {
      parsedLineItems = typeof lineItems === 'string' ? JSON.parse(lineItems) : lineItems;
    } catch {
      parsedLineItems = [];
    }
  }

  const uploadedAttachments = (req.files || []).map((f) => `/uploads/${f.filename}`);

  const previousLowestProvider = requirement.lowestBidProvider
    ? requirement.lowestBidProvider.toString()
    : null;
  const previousLowestAmount = requirement.lowestBidAmount;

  let bid = await Bid.findOne({ requirement: requirementId, provider: req.user._id });
  let isRevision = false;

  if (bid) {
    isRevision = true;
    // Reverse auction rule: revised bid must strictly lower the provider's own previous bid
    if (numericAmount >= bid.amount) {
      throw new ApiError(
        400,
        `In a reverse auction, your revised bid must be lower than your previous bid (₹${bid.amount.toLocaleString('en-IN')}).`
      );
    }

    bid.history.push({
      amount: bid.amount,
      deliveryDays: bid.deliveryDays,
      message: bid.message,
      updatedAt: new Date(),
    });

    bid.amount = numericAmount;
    bid.deliveryDays = numericDays;
    bid.message = message;
    bid.lineItems = parsedLineItems;
    if (warranty !== undefined) bid.warranty = warranty;
    if (uploadedAttachments.length > 0) {
      bid.attachments = [...bid.attachments, ...uploadedAttachments].slice(0, 5);
    }
    await bid.save();
  } else {
    const existingCount = await Bid.countDocuments({ requirement: requirementId });
    bid = await Bid.create({
      requirement: requirementId,
      provider: req.user._id,
      aliasLabel: `Provider #${existingCount + 1}`,
      amount: numericAmount,
      deliveryDays: numericDays,
      message,
      lineItems: parsedLineItems,
      warranty: warranty || '',
      attachments: uploadedAttachments,
      history: [],
    });
  }

  // Recompute requirement aggregates from active/shortlisted bids
  const activeBids = await Bid.find({
    requirement: requirementId,
    status: { $in: ['active', 'shortlisted'] },
  }).sort({ amount: 1, createdAt: 1 });

  requirement.bidCount = activeBids.length;
  if (activeBids.length > 0) {
    requirement.lowestBidAmount = activeBids[0].amount;
    requirement.lowestBidProvider = activeBids[0].provider;
  }

  // Anti-sniping rule
  const antiSnipe = await getAntiSnipeConfig();
  const timeLeftMs = new Date(requirement.endsAt).getTime() - Date.now();
  const windowMs = (antiSnipe.windowMinutes || 3) * 60 * 1000;
  const maxExt = antiSnipe.maxExtensions || 3;
  const extendMs = (antiSnipe.extendMinutes || 5) * 60 * 1000;
  let extended = false;

  if (timeLeftMs <= windowMs && requirement.extensionsCount < maxExt) {
    requirement.endsAt = new Date(new Date(requirement.endsAt).getTime() + extendMs);
    requirement.extensionsCount += 1;
    extended = true;
  }

  const remainingAfter = new Date(requirement.endsAt).getTime() - Date.now();
  requirement.status = remainingAfter <= 60 * 60 * 1000 ? 'closing_soon' : 'open';

  await requirement.save();

  // Notify customer
  await notifyUser({
    userId: requirement.customer,
    type: 'new_bid',
    title: isRevision ? 'Lower Bid Received!' : 'New Quotation Received',
    message: `${bid.aliasLabel} ${isRevision ? 'lowered their quote to' : 'quoted'} ₹${numericAmount.toLocaleString('en-IN')} on "${requirement.title}".`,
    link: `/auctions/${requirement._id}`,
    meta: { requirementId: requirement._id, amount: numericAmount },
  });

  // Notify previous lowest bidder if outbid in an open auction
  if (
    requirement.auctionType === 'open' &&
    previousLowestProvider &&
    previousLowestProvider !== req.user._id.toString() &&
    (previousLowestAmount === null || numericAmount < previousLowestAmount)
  ) {
    await notifyUser({
      userId: previousLowestProvider,
      type: 'outbid',
      title: 'You have been outbid!',
      message: `A competitor quoted ₹${numericAmount.toLocaleString('en-IN')} on "${requirement.title}". Lower your bid to regain the lead.`,
      link: `/auctions/${requirement._id}`,
      meta: { requirementId: requirement._id, newLowest: numericAmount },
    });
  }

  const io = getSocketIO();
  if (io) {
    const anonymizedBid = {
      _id: bid._id,
      aliasLabel: bid.aliasLabel,
      amount: bid.amount,
      deliveryDays: bid.deliveryDays,
      warranty: bid.warranty,
      status: bid.status,
      createdAt: bid.createdAt,
      updatedAt: bid.updatedAt,
    };

    io.to(`auction:${requirement._id}`).emit('bid:new', {
      requirementId: requirement._id,
      bid: requirement.auctionType === 'open' ? anonymizedBid : null,
      lowestBidAmount: requirement.auctionType === 'open' ? requirement.lowestBidAmount : null,
      bidCount: requirement.bidCount,
      endsAt: requirement.endsAt,
      extensionsCount: requirement.extensionsCount,
      extended,
      isRevision,
    });

    io.emit('auction:updated', {
      requirementId: requirement._id,
      lowestBidAmount: requirement.auctionType === 'open' ? requirement.lowestBidAmount : null,
      bidCount: requirement.bidCount,
      endsAt: requirement.endsAt,
      status: requirement.status,
    });

    if (extended) {
      io.to(`auction:${requirement._id}`).emit('auction:extended', {
        requirementId: requirement._id,
        endsAt: requirement.endsAt,
        extensionsCount: requirement.extensionsCount,
        extendMinutes: antiSnipe.extendMinutes || 5,
      });
    }
  }

  return sendResponse(
    res,
    isRevision ? 200 : 201,
    isRevision ? 'Bid lowered successfully.' : 'Bid submitted successfully.',
    {
      bid,
      requirement: {
        _id: requirement._id,
        lowestBidAmount: requirement.lowestBidAmount,
        bidCount: requirement.bidCount,
        endsAt: requirement.endsAt,
        extensionsCount: requirement.extensionsCount,
      },
      extended,
    }
  );
});

exports.shortlistBid = asyncHandler(async (req, res) => {
  const { bidId } = req.params;
  const bid = await Bid.findById(bidId);
  if (!bid) throw new ApiError(404, 'Bid not found.');

  const requirement = await Requirement.findById(bid.requirement);
  if (!requirement) throw new ApiError(404, 'Requirement not found.');

  if (requirement.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the requirement owner can shortlist bids.');
  }

  if (bid.status === 'awarded' || bid.status === 'not_selected') {
    throw new ApiError(400, 'Cannot shortlist after award.');
  }

  bid.status = bid.status === 'shortlisted' ? 'active' : 'shortlisted';
  await bid.save();

  return sendResponse(res, 200, `Bid ${bid.status === 'shortlisted' ? 'shortlisted' : 'removed from shortlist'}.`, bid);
});

exports.awardBid = asyncHandler(async (req, res) => {
  const { bidId } = req.params;
  const bid = await Bid.findById(bidId);
  if (!bid) throw new ApiError(404, 'Bid not found.');

  const requirement = await Requirement.findById(bid.requirement);
  if (!requirement) throw new ApiError(404, 'Requirement not found.');

  if (requirement.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the requirement owner can award a bid.');
  }

  if (!['open', 'closing_soon', 'closed'].includes(requirement.status)) {
    throw new ApiError(400, `Cannot award a requirement with status "${requirement.status}".`);
  }

  const existingOrder = await Order.findOne({ requirement: requirement._id });
  if (existingOrder) {
    throw new ApiError(409, 'An order has already been created for this requirement.');
  }

  bid.status = 'awarded';
  await bid.save();

  const losingBids = await Bid.find({
    requirement: requirement._id,
    _id: { $ne: bid._id },
    status: { $in: ['active', 'shortlisted'] },
  });

  await Bid.updateMany(
    { requirement: requirement._id, _id: { $ne: bid._id } },
    { $set: { status: 'not_selected' } }
  );

  requirement.status = 'awarded';
  requirement.awardedBid = bid._id;
  requirement.awardedProvider = bid.provider;
  requirement.lowestBidAmount = bid.amount;
  await requirement.save();

  const commissionPercent = await getCommissionPercent();
  const commissionAmount = Math.round((bid.amount * commissionPercent) / 100);
  const netProviderAmount = bid.amount - commissionAmount;

  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = Math.floor(1000 + Math.random() * 9000);
  const orderNumber = `BN-${datePart}-${randPart}`;

  const order = await Order.create({
    orderNumber,
    requirement: requirement._id,
    bid: bid._id,
    customer: requirement.customer,
    provider: bid.provider,
    agreedAmount: bid.amount,
    commissionPercent,
    commissionAmount,
    netProviderAmount,
    status: 'awarded',
    escrowStatus: 'unpaid',
    milestones: [
      { title: 'Scope Confirmation & Mobilization', status: 'in_progress', note: 'Order awarded to provider' },
      { title: 'Core Service Execution', status: 'pending', note: '' },
      { title: 'Final Inspection & Handover', status: 'pending', note: '' },
    ],
  });

  await notifyUser({
    userId: bid.provider,
    type: 'awarded',
    title: 'Congratulations! You Won the Bid',
    message: `Your quotation of ₹${bid.amount.toLocaleString('en-IN')} was awarded for "${requirement.title}". Order #${order.orderNumber} is ready.`,
    link: `/orders/${order._id}`,
    meta: { orderId: order._id, requirementId: requirement._id },
  });

  for (const loser of losingBids) {
    await notifyUser({
      userId: loser.provider,
      type: 'not_selected',
      title: 'Auction Awarded to Another Provider',
      message: `The customer selected another quotation for "${requirement.title}". Keep bidding on active auctions!`,
      link: `/browse`,
      meta: { requirementId: requirement._id },
    });
  }

  await logAudit({
    actor: req.user._id,
    action: 'BID_AWARDED',
    targetType: 'Order',
    targetId: order._id,
    details: { requirementId: requirement._id, bidId: bid._id, agreedAmount: bid.amount },
    ip: req.ip,
  });

  const io = getSocketIO();
  if (io) {
    io.to(`auction:${requirement._id}`).emit('auction:awarded', {
      requirementId: requirement._id,
      awardedBidId: bid._id,
      orderId: order._id,
    });
  }

  return sendResponse(res, 200, 'Bid awarded and order created!', { order, requirement, bid });
});

exports.getMyBids = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = { provider: req.user._id };
  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));

  const [bids, total] = await Promise.all([
    Bid.find(filter)
      .populate({
        path: 'requirement',
        populate: [
          { path: 'category', select: 'name slug icon' },
          { path: 'customer', select: 'name city avatar' },
        ],
      })
      .sort({ updatedAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Bid.countDocuments(filter),
  ]);

  const enriched = bids.map((b) => {
    const obj = b.toObject();
    const reqDoc = obj.requirement;
    const isLeading =
      reqDoc &&
      reqDoc.auctionType === 'open' &&
      reqDoc.lowestBidAmount !== null &&
      obj.amount <= reqDoc.lowestBidAmount;
    obj.isLeading = isLeading;
    return obj;
  });

  return sendResponse(res, 200, 'My bids fetched.', enriched, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});
