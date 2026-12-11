const mongoose = require('mongoose');
const Requirement = require('../models/Requirement');
const Bid = require('../models/Bid');
const Question = require('../models/Question');
const Watchlist = require('../models/Watchlist');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');
const { logAudit } = require('../services/auditService');
const { getSocketIO } = require('../services/notificationService');

exports.listRequirements = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    city,
    budgetMin,
    budgetMax,
    timeLeft,
    auctionType,
    status,
    customer,
    sort = 'ending_soon',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};

  if (status === 'active') {
    filter.status = { $in: ['open', 'closing_soon'] };
  } else if (status) {
    filter.status = status;
  } else if (!customer) {
    // Default public listing excludes drafts
    filter.status = { $ne: 'draft' };
  }

  if (category && mongoose.Types.ObjectId.isValid(category)) {
    filter.category = category;
  }
  if (city) {
    filter.city = { $regex: new RegExp(city, 'i') };
  }
  if (auctionType && ['open', 'sealed'].includes(auctionType)) {
    filter.auctionType = auctionType;
  }
  if (customer && mongoose.Types.ObjectId.isValid(customer)) {
    filter.customer = customer;
  }
  if (budgetMin) {
    filter.budgetMax = { $gte: Number(budgetMin) };
  }
  if (budgetMax) {
    filter.budgetMin = { $lte: Number(budgetMax) };
  }
  if (timeLeft) {
    const now = Date.now();
    const hoursMap = { '1h': 1, '6h': 6, '24h': 24, '3d': 72, '7d': 168 };
    const hrs = hoursMap[timeLeft];
    if (hrs) {
      filter.endsAt = { $gt: new Date(now), $lte: new Date(now + hrs * 3600 * 1000) };
    }
  }
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { city: { $regex: search, $options: 'i' } },
    ];
  }

  let sortObj = { endsAt: 1 };
  if (sort === 'newest') sortObj = { createdAt: -1 };
  else if (sort === 'highest_budget') sortObj = { budgetMax: -1 };
  else if (sort === 'most_bids') sortObj = { bidCount: -1 };
  else if (sort === 'lowest_bid') sortObj = { lowestBidAmount: 1 };
  else if (sort === 'ending_soon') sortObj = { endsAt: 1 };

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Requirement.find(filter)
      .populate('category', 'name slug icon')
      .populate('customer', 'name city avatar')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum),
    Requirement.countDocuments(filter),
  ]);

  let watchSet = new Set();
  if (req.user) {
    const watches = await Watchlist.find({
      user: req.user._id,
      requirement: { $in: items.map((i) => i._id) },
    });
    watchSet = new Set(watches.map((w) => w.requirement.toString()));
  }

  const data = items.map((item) => {
    const obj = item.toObject();
    if (obj.auctionType === 'sealed' && (!req.user || req.user._id.toString() !== obj.customer?._id?.toString())) {
      obj.lowestBidAmount = null;
      obj.lowestBid = null;
    }
    obj.isWatchlisted = watchSet.has(obj._id.toString());
    return obj;
  });

  return sendResponse(res, 200, 'Requirements fetched.', data, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

exports.getRequirementById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid requirement ID.');
  }

  const requirement = await Requirement.findById(id)
    .populate('category', 'name slug icon subcategories')
    .populate('customer', 'name city avatar createdAt')
    .populate('awardedProvider', 'name city avatar');

  if (!requirement) {
    throw new ApiError(404, 'Requirement not found.');
  }

  const isOwner = req.user && requirement.customer._id.toString() === req.user._id.toString();
  const isAdmin = req.user && req.user.role === 'admin';

  if (requirement.status === 'draft' && !isOwner && !isAdmin) {
    throw new ApiError(403, 'This requirement is a draft.');
  }

  const questions = await Question.find({ requirement: id })
    .populate('askedBy', 'name role avatar')
    .populate('answeredBy', 'name role avatar')
    .sort({ createdAt: -1 });

  const allBids = await Bid.find({ requirement: id, status: { $ne: 'withdrawn' } })
    .populate('provider', 'name city avatar')
    .sort({ amount: 1, createdAt: 1 });

  let bidsPayload = [];
  let myBid = null;

  if (isOwner || isAdmin || requirement.status === 'awarded' || requirement.status === 'completed') {
    // Enrich with provider profiles for customer/admin comparison
    const providerIds = allBids.map((b) => b.provider._id);
    const profiles = await ProviderProfile.find({ user: { $in: providerIds } });
    const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

    // Compute comparison badges
    let minAmount = Infinity;
    let minDelivery = Infinity;
    let maxRating = -1;

    allBids.forEach((b) => {
      if (b.amount < minAmount) minAmount = b.amount;
      if (b.deliveryDays < minDelivery) minDelivery = b.deliveryDays;
      const prof = profileMap.get(b.provider._id.toString());
      if (prof && prof.ratingAvg > maxRating) maxRating = prof.ratingAvg;
    });

    bidsPayload = allBids.map((b) => {
      const prof = profileMap.get(b.provider._id.toString());
      const badges = [];
      if (b.amount === minAmount) badges.push('Lowest price');
      if (b.deliveryDays === minDelivery) badges.push('Fastest delivery');
      if (prof && prof.ratingAvg > 0 && prof.ratingAvg === maxRating) badges.push('Top rated');
      if (
        b.amount <= minAmount * 1.1 &&
        prof &&
        prof.ratingAvg >= 4.0 &&
        b.deliveryDays <= minDelivery * 1.3
      ) {
        badges.push('Best value');
      }

      const canSeeIdentity = isOwner || isAdmin || (req.user && b.provider._id.toString() === req.user._id.toString()) || b.status === 'awarded';
      const obj = b.toObject();
      if (!canSeeIdentity) {
        obj.provider = { _id: null, name: obj.aliasLabel };
      } else {
        obj.providerProfile = prof
          ? {
              _id: prof._id,
              businessName: prof.businessName,
              ratingAvg: prof.ratingAvg,
              ratingCount: prof.ratingCount,
              completedJobs: prof.completedJobs,
              yearsOfExperience: prof.yearsOfExperience,
              verificationStatus: prof.verificationStatus,
            }
          : null;
      }
      obj.badges = badges;
      obj.isMine = Boolean(req.user && b.provider._id.toString() === req.user._id.toString());
      if (obj.isMine) myBid = obj;
      return obj;
    });
  } else if (requirement.auctionType === 'open') {
    bidsPayload = allBids.map((b) => {
      const isMine = Boolean(req.user && b.provider._id.toString() === req.user._id.toString());
      const item = {
        _id: b._id,
        aliasLabel: b.aliasLabel,
        amount: b.amount,
        deliveryDays: b.deliveryDays,
        warranty: b.warranty,
        status: b.status,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt,
        isMine,
        history: isMine ? b.history : [],
        message: isMine ? b.message : undefined,
        lineItems: isMine ? b.lineItems : undefined,
      };
      if (isMine) myBid = item;
      return item;
    });
  } else {
    // Sealed auction: provider only sees their own bid
    if (req.user) {
      const found = allBids.find((b) => b.provider._id.toString() === req.user._id.toString());
      if (found) {
        myBid = { ...found.toObject(), isMine: true };
        bidsPayload = [myBid];
      }
    }
  }

  let isWatchlisted = false;
  if (req.user) {
    const watch = await Watchlist.findOne({ user: req.user._id, requirement: id });
    isWatchlisted = Boolean(watch);
  }

  const reqObj = requirement.toObject();
  if (reqObj.auctionType === 'sealed' && !isOwner && !isAdmin && reqObj.status !== 'awarded' && reqObj.status !== 'completed') {
    reqObj.lowestBidAmount = null;
    reqObj.lowestBid = null;
  }

  return sendResponse(res, 200, 'Requirement fetched.', {
    requirement: reqObj,
    bids: bidsPayload,
    myBid,
    questions,
    isWatchlisted,
  });
});

exports.createRequirement = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    subcategory,
    budgetMin,
    budgetMax,
    city,
    preferredStartDate,
    durationHours,
    auctionType,
    status,
  } = req.body;

  if (Number(budgetMin) > Number(budgetMax)) {
    throw new ApiError(400, 'Minimum budget cannot exceed maximum budget.');
  }

  const catExists = await Category.findById(category);
  if (!catExists) {
    throw new ApiError(404, 'Selected category not found.');
  }

  const hrs = Math.max(0.1, Number(durationHours) || 24);
  const startsAt = new Date();
  const endsAt = new Date(startsAt.getTime() + hrs * 60 * 60 * 1000);

  const attachments = (req.files || []).map((f) => `/uploads/${f.filename}`);

  const initialStatus = status === 'draft' ? 'draft' : hrs <= 1 ? 'closing_soon' : 'open';

  const requirement = await Requirement.create({
    customer: req.user._id,
    title,
    description,
    category,
    subcategory: subcategory || '',
    budgetMin: Number(budgetMin),
    budgetMax: Number(budgetMax),
    city,
    preferredStartDate: preferredStartDate ? new Date(preferredStartDate) : undefined,
    durationHours: hrs,
    auctionType: auctionType === 'sealed' ? 'sealed' : 'open',
    attachments,
    status: initialStatus,
    startsAt,
    endsAt,
    originalEndsAt: endsAt,
  });

  await requirement.populate('category', 'name slug icon');
  await requirement.populate('customer', 'name city avatar');

  await logAudit({
    actor: req.user._id,
    action: 'REQUIREMENT_CREATED',
    targetType: 'Requirement',
    targetId: requirement._id,
    details: { title: requirement.title, status: requirement.status },
    ip: req.ip,
  });

  const io = getSocketIO();
  if (io && requirement.status !== 'draft') {
    io.emit('auction:created', requirement);
  }

  return sendResponse(res, 201, 'Requirement created successfully.', requirement);
});

exports.updateRequirement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const requirement = await Requirement.findById(id);
  if (!requirement) throw new ApiError(404, 'Requirement not found.');

  if (requirement.customer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to update this requirement.');
  }

  if (['awarded', 'completed', 'cancelled'].includes(requirement.status)) {
    throw new ApiError(400, `Cannot modify a requirement that is ${requirement.status}.`);
  }

  if (requirement.bidCount > 0) {
    // After bids arrive, only allow extending deadline or adding clarification
    const { extendHours, clarification } = req.body;
    if (!extendHours && !clarification) {
      throw new ApiError(
        400,
        'Bids have already been placed. You may only extend the deadline or add a clarification.'
      );
    }
    if (extendHours && Number(extendHours) > 0) {
      const currentEnd = Math.max(Date.now(), new Date(requirement.endsAt).getTime());
      requirement.endsAt = new Date(currentEnd + Number(extendHours) * 3600 * 1000);
      if (['closed', 'expired'].includes(requirement.status)) {
        requirement.status = 'open';
      }
    }
    if (clarification && clarification.trim()) {
      requirement.description += `\n\n[Clarification ${new Date().toLocaleDateString()}]: ${clarification.trim()}`;
    }
  } else {
    const {
      title,
      description,
      category,
      subcategory,
      budgetMin,
      budgetMax,
      city,
      preferredStartDate,
      durationHours,
      auctionType,
      status,
    } = req.body;

    if (title !== undefined) requirement.title = title;
    if (description !== undefined) requirement.description = description;
    if (category !== undefined) requirement.category = category;
    if (subcategory !== undefined) requirement.subcategory = subcategory;
    if (budgetMin !== undefined) requirement.budgetMin = Number(budgetMin);
    if (budgetMax !== undefined) requirement.budgetMax = Number(budgetMax);
    if (requirement.budgetMin > requirement.budgetMax) {
      throw new ApiError(400, 'Minimum budget cannot exceed maximum budget.');
    }
    if (city !== undefined) requirement.city = city;
    if (preferredStartDate !== undefined) {
      requirement.preferredStartDate = preferredStartDate ? new Date(preferredStartDate) : null;
    }
    if (auctionType !== undefined) requirement.auctionType = auctionType;
    if (durationHours !== undefined) {
      const hrs = Number(durationHours);
      requirement.durationHours = hrs;
      requirement.endsAt = new Date(Date.now() + hrs * 3600 * 1000);
      requirement.originalEndsAt = requirement.endsAt;
    }
    if (status === 'open' && requirement.status === 'draft') {
      requirement.status = 'open';
    }
  }

  await requirement.save();
  await requirement.populate('category', 'name slug icon');

  const io = getSocketIO();
  if (io) {
    io.to(`auction:${requirement._id}`).emit('auction:updated', {
      requirementId: requirement._id,
      endsAt: requirement.endsAt,
      status: requirement.status,
    });
  }

  return sendResponse(res, 200, 'Requirement updated.', requirement);
});

exports.cancelRequirement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const requirement = await Requirement.findById(id);
  if (!requirement) throw new ApiError(404, 'Requirement not found.');

  const isOwner = requirement.customer.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized.');
  }

  if (requirement.bidCount > 0 && req.user.role !== 'admin') {
    throw new ApiError(400, 'Cannot cancel after bids have been placed.');
  }

  if (['awarded', 'completed'].includes(requirement.status)) {
    throw new ApiError(400, 'Cannot cancel an awarded or completed requirement.');
  }

  requirement.status = 'cancelled';
  await requirement.save();

  await logAudit({
    actor: req.user._id,
    action: 'REQUIREMENT_CANCELLED',
    targetType: 'Requirement',
    targetId: requirement._id,
    ip: req.ip,
  });

  return sendResponse(res, 200, 'Requirement cancelled.', requirement);
});

exports.getMyRequirements = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = { customer: req.user._id };
  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));

  const [items, total] = await Promise.all([
    Requirement.find(filter)
      .populate('category', 'name slug icon')
      .populate('awardedProvider', 'name avatar city')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Requirement.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'My requirements fetched.', items, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

exports.toggleWatchlist = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const requirement = await Requirement.findById(id);
  if (!requirement) throw new ApiError(404, 'Requirement not found.');

  const existing = await Watchlist.findOne({ user: req.user._id, requirement: id });
  if (existing) {
    await existing.deleteOne();
    return sendResponse(res, 200, 'Removed from watchlist.', { watchlisted: false });
  }

  await Watchlist.create({ user: req.user._id, requirement: id });
  return sendResponse(res, 200, 'Added to watchlist.', { watchlisted: true });
});

exports.getMyWatchlist = asyncHandler(async (req, res) => {
  const items = await Watchlist.find({ user: req.user._id })
    .populate({
      path: 'requirement',
      populate: [
        { path: 'category', select: 'name slug icon' },
        { path: 'customer', select: 'name city avatar' },
      ],
    })
    .sort({ createdAt: -1 });

  const requirements = items.map((w) => w.requirement).filter(Boolean);
  return sendResponse(res, 200, 'Watchlist fetched.', requirements);
});
