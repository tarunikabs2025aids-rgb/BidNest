const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Requirement = require('../models/Requirement');
const Bid = require('../models/Bid');
const Order = require('../models/Order');
const Dispute = require('../models/Dispute');
const AuditLog = require('../models/AuditLog');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');
const { notifyUser } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');
const {
  getCommissionPercent,
  getAntiSnipeConfig,
  setSetting,
} = require('../services/settingsService');

exports.listUsers = asyncHandler(async (req, res) => {
  const { search, role, isBlocked, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (isBlocked === 'true') filter.isBlocked = true;
  if (isBlocked === 'false') filter.isBlocked = false;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { city: { $regex: search, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'Users fetched.', users, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

exports.toggleBlockUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (user.role === 'admin') throw new ApiError(400, 'Cannot block an admin user.');

  user.isBlocked = !user.isBlocked;
  await user.save();

  await logAudit({
    actor: req.user._id,
    action: user.isBlocked ? 'USER_BLOCKED' : 'USER_UNBLOCKED',
    targetType: 'User',
    targetId: user._id,
    details: { email: user.email },
    ip: req.ip,
  });

  return sendResponse(
    res,
    200,
    `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully.`,
    user
  );
});

exports.listVerifications = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.verificationStatus = status;

  const profiles = await ProviderProfile.find(filter)
    .populate('user', 'name email phone city avatar createdAt')
    .populate('categories', 'name slug')
    .sort({ createdAt: -1 });

  return sendResponse(res, 200, 'Provider verifications fetched.', profiles);
});

exports.verifyProvider = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  if (!['verified', 'rejected', 'pending'].includes(status)) {
    throw new ApiError(400, 'Invalid verification status.');
  }

  const profile = await ProviderProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, 'Provider profile not found.');

  profile.verificationStatus = status;
  if (note !== undefined) profile.verificationNote = note;
  await profile.save();

  await notifyUser({
    userId: profile.user,
    type: 'verification_result',
    title:
      status === 'verified'
        ? 'Provider Account Verified!'
        : status === 'rejected'
        ? 'Verification Needs Attention'
        : 'Verification Status Updated',
    message:
      status === 'verified'
        ? `Your business "${profile.businessName}" is now verified! You can now bid on live auctions.`
        : `Your verification status was updated to ${status}. ${note || ''}`,
    link: '/provider/profile',
  });

  await logAudit({
    actor: req.user._id,
    action: `PROVIDER_${status.toUpperCase()}`,
    targetType: 'ProviderProfile',
    targetId: profile._id,
    details: { businessName: profile.businessName, note },
    ip: req.ip,
  });

  return sendResponse(res, 200, `Provider marked as ${status}.`, profile);
});

exports.listAllAuctions = asyncHandler(async (req, res) => {
  const { search, status, flagged, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (flagged === 'true') filter.isFlagged = true;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { city: { $regex: search, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));

  const [items, total] = await Promise.all([
    Requirement.find(filter)
      .populate('category', 'name')
      .populate('customer', 'name email')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Requirement.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'Auctions fetched.', items, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

exports.flagAuction = asyncHandler(async (req, res) => {
  const { isFlagged, flagReason } = req.body;
  const reqDoc = await Requirement.findById(req.params.id);
  if (!reqDoc) throw new ApiError(404, 'Auction not found.');

  reqDoc.isFlagged = isFlagged !== undefined ? Boolean(isFlagged) : !reqDoc.isFlagged;
  if (flagReason !== undefined) reqDoc.flagReason = flagReason;
  await reqDoc.save();

  await logAudit({
    actor: req.user._id,
    action: reqDoc.isFlagged ? 'AUCTION_FLAGGED' : 'AUCTION_UNFLAGGED',
    targetType: 'Requirement',
    targetId: reqDoc._id,
    details: { reason: reqDoc.flagReason },
    ip: req.ip,
  });

  return sendResponse(res, 200, 'Auction flag updated.', reqDoc);
});

exports.getPlatformAnalytics = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalCustomers,
    totalProviders,
    verifiedProviders,
    pendingVerifications,
    totalAuctions,
    openAuctions,
    totalBids,
    totalOrders,
    openDisputes,
    orders,
    awardedReqs,
    categoryDist,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'provider' }),
    ProviderProfile.countDocuments({ verificationStatus: 'verified' }),
    ProviderProfile.countDocuments({ verificationStatus: 'pending' }),
    Requirement.countDocuments(),
    Requirement.countDocuments({ status: { $in: ['open', 'closing_soon'] } }),
    Bid.countDocuments(),
    Order.countDocuments(),
    Dispute.countDocuments({ status: { $in: ['open', 'under_review'] } }),
    Order.find().select('agreedAmount commissionAmount createdAt status'),
    Requirement.find({ status: { $in: ['awarded', 'completed'] }, lowestBidAmount: { $ne: null } }).select(
      'budgetMax lowestBidAmount'
    ),
    Requirement.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      { $project: { name: { $ifNull: ['$cat.name', 'Other'] }, count: 1 } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const gmv = orders.reduce((acc, o) => acc + (o.agreedAmount || 0), 0);
  const totalCommission = orders.reduce((acc, o) => acc + (o.commissionAmount || 0), 0);
  const totalSavings = awardedReqs.reduce(
    (acc, r) => acc + Math.max(0, (r.budgetMax || 0) - (r.lowestBidAmount || 0)),
    0
  );

  // Build 7-day activity series
  const dailyActivity = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const nextD = new Date(d.getTime() + 24 * 3600 * 1000);
    const label = d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

    const [auctionsCount, bidsCount] = await Promise.all([
      Requirement.countDocuments({ createdAt: { $gte: d, $lt: nextD } }),
      Bid.countDocuments({ createdAt: { $gte: d, $lt: nextD } }),
    ]);

    dailyActivity.push({ date: label, auctions: auctionsCount, bids: bidsCount });
  }

  return sendResponse(res, 200, 'Platform analytics fetched.', {
    summary: {
      totalUsers,
      totalCustomers,
      totalProviders,
      verifiedProviders,
      pendingVerifications,
      totalAuctions,
      openAuctions,
      totalBids,
      totalOrders,
      openDisputes,
      gmv,
      totalCommission,
      totalSavings,
    },
    categoryDistribution: categoryDist,
    dailyActivity,
  });
});

exports.getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find()
    .populate('actor', 'name email role')
    .sort({ createdAt: -1 })
    .limit(100);
  return sendResponse(res, 200, 'Audit logs fetched.', logs);
});

exports.getSettings = asyncHandler(async (req, res) => {
  const [commissionPercent, antiSnipe] = await Promise.all([
    getCommissionPercent(),
    getAntiSnipeConfig(),
  ]);
  return sendResponse(res, 200, 'Settings fetched.', { commissionPercent, antiSnipe });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const { commissionPercent, antiSnipe } = req.body;
  if (commissionPercent !== undefined) {
    const num = Number(commissionPercent);
    if (isNaN(num) || num < 0 || num > 30) {
      throw new ApiError(400, 'Commission percent must be between 0 and 30.');
    }
    await setSetting('commissionPercent', num);
  }
  if (antiSnipe) {
    await setSetting('antiSnipe', {
      windowMinutes: Number(antiSnipe.windowMinutes) || 3,
      extendMinutes: Number(antiSnipe.extendMinutes) || 5,
      maxExtensions: Number(antiSnipe.maxExtensions) || 3,
    });
  }

  await logAudit({
    actor: req.user._id,
    action: 'SETTINGS_UPDATED',
    targetType: 'PlatformSetting',
    details: { commissionPercent, antiSnipe },
    ip: req.ip,
  });

  const updated = {
    commissionPercent: await getCommissionPercent(),
    antiSnipe: await getAntiSnipeConfig(),
  };
  return sendResponse(res, 200, 'Platform settings updated.', updated);
});

exports.exportCsv = asyncHandler(async (req, res) => {
  const { type = 'orders' } = req.query;

  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  if (type === 'bids') {
    const bids = await Bid.find()
      .populate('requirement', 'title city status')
      .populate('provider', 'name email')
      .sort({ createdAt: -1 })
      .limit(500);

    const header = 'Bid ID,Requirement,City,Provider,Email,Amount (INR),Delivery Days,Status,Created At';
    const rows = bids.map((b) =>
      [
        b._id,
        b.requirement?.title || '',
        b.requirement?.city || '',
        b.provider?.name || '',
        b.provider?.email || '',
        b.amount,
        b.deliveryDays,
        b.status,
        b.createdAt.toISOString(),
      ]
        .map(escapeCsv)
        .join(',')
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="bidnest-bids.csv"');
    return res.send([header, ...rows].join('\n'));
  }

  const orders = await Order.find()
    .populate('requirement', 'title city')
    .populate('customer', 'name email')
    .populate('provider', 'name email')
    .sort({ createdAt: -1 })
    .limit(500);

  const header =
    'Order Number,Requirement,Customer,Provider,Agreed Amount (INR),Commission (INR),Net Provider (INR),Status,Escrow Status,Created At';
  const rows = orders.map((o) =>
    [
      o.orderNumber,
      o.requirement?.title || '',
      o.customer?.name || '',
      o.provider?.name || '',
      o.agreedAmount,
      o.commissionAmount,
      o.netProviderAmount,
      o.status,
      o.escrowStatus,
      o.createdAt.toISOString(),
    ]
      .map(escapeCsv)
      .join(',')
  );

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="bidnest-orders.csv"');
  return res.send([header, ...rows].join('\n'));
});
