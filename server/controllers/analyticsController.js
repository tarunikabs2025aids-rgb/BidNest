const Requirement = require('../models/Requirement');
const Bid = require('../models/Bid');
const Order = require('../models/Order');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const { sendResponse, asyncHandler } = require('../utils/apiResponse');

exports.getPublicStats = asyncHandler(async (req, res) => {
  const [activeAuctions, verifiedProviders, completedOrders, awardedReqs] = await Promise.all([
    Requirement.countDocuments({ status: { $in: ['open', 'closing_soon'] } }),
    ProviderProfile.countDocuments({ verificationStatus: 'verified' }),
    Order.countDocuments({ status: 'completed' }),
    Requirement.find({
      status: { $in: ['awarded', 'completed'] },
      lowestBidAmount: { $ne: null },
    }).select('budgetMax lowestBidAmount'),
  ]);

  let totalBudget = 0;
  let totalSaved = 0;
  awardedReqs.forEach((r) => {
    if (r.budgetMax > 0 && r.lowestBidAmount > 0 && r.budgetMax >= r.lowestBidAmount) {
      totalBudget += r.budgetMax;
      totalSaved += r.budgetMax - r.lowestBidAmount;
    }
  });

  const avgSavingsPercent =
    totalBudget > 0 ? Math.round((totalSaved / totalBudget) * 100) : 22;

  return sendResponse(res, 200, 'Public stats fetched.', {
    activeAuctions,
    verifiedProviders,
    completedJobs: completedOrders,
    avgSavingsPercent,
    totalSaved,
  });
});

exports.getCustomerDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [requirements, orders] = await Promise.all([
    Requirement.find({ customer: userId })
      .populate('category', 'name slug icon')
      .sort({ createdAt: -1 }),
    Order.find({ customer: userId })
      .populate('requirement', 'title budgetMax')
      .populate('provider', 'name avatar city')
      .sort({ createdAt: -1 }),
  ]);

  const activeAuctions = requirements.filter((r) => ['open', 'closing_soon'].includes(r.status));
  const totalBidsReceived = requirements.reduce((sum, r) => sum + (r.bidCount || 0), 0);

  let totalSavings = 0;
  requirements.forEach((r) => {
    if (['awarded', 'completed'].includes(r.status) && r.lowestBidAmount) {
      totalSavings += Math.max(0, r.budgetMax - r.lowestBidAmount);
    }
  });

  const totalSpent = orders
    .filter((o) => o.escrowStatus !== 'refunded')
    .reduce((sum, o) => sum + (o.agreedAmount || 0), 0);

  // Spending chart grouped by category
  const spendByCat = {};
  for (const r of requirements) {
    if (['awarded', 'completed'].includes(r.status) && r.lowestBidAmount) {
      const catName = r.category?.name || 'Other';
      if (!spendByCat[catName]) {
        spendByCat[catName] = { category: catName, budget: 0, paid: 0 };
      }
      spendByCat[catName].budget += r.budgetMax;
      spendByCat[catName].paid += r.lowestBidAmount;
    }
  }

  return sendResponse(res, 200, 'Customer dashboard fetched.', {
    stats: {
      totalRequirements: requirements.length,
      activeAuctions: activeAuctions.length,
      totalBidsReceived,
      totalSavings,
      totalSpent,
      activeOrders: orders.filter((o) => ['awarded', 'in_progress'].includes(o.status)).length,
    },
    spendingChart: Object.values(spendByCat),
    recentRequirements: requirements.slice(0, 5),
    recentOrders: orders.slice(0, 5),
  });
});

exports.getProviderDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [profile, bids, orders] = await Promise.all([
    ProviderProfile.findOne({ user: userId }).populate('categories', 'name slug icon'),
    Bid.find({ provider: userId })
      .populate({
        path: 'requirement',
        populate: { path: 'category', select: 'name slug icon' },
      })
      .sort({ updatedAt: -1 }),
    Order.find({ provider: userId })
      .populate('requirement', 'title city')
      .populate('customer', 'name avatar city')
      .sort({ createdAt: -1 }),
  ]);

  const activeBids = bids.filter(
    (b) => b.requirement && ['open', 'closing_soon'].includes(b.requirement.status)
  );
  const wonBids = bids.filter((b) => b.status === 'awarded');
  const decidedBids = bids.filter((b) => ['awarded', 'not_selected'].includes(b.status));
  const winRate =
    decidedBids.length > 0 ? Math.round((wonBids.length / decidedBids.length) * 100) : 0;

  const totalEarnings = orders
    .filter((o) => o.escrowStatus === 'released' || o.status === 'completed')
    .reduce((sum, o) => sum + (o.netProviderAmount || o.agreedAmount), 0);

  // Recommended open auctions matching provider's categories or serviceAreas
  const recFilter = {
    status: { $in: ['open', 'closing_soon'] },
    customer: { $ne: userId },
  };
  if (profile?.categories?.length) {
    recFilter.$or = [{ category: { $in: profile.categories.map((c) => c._id) } }];
    if (profile.serviceAreas?.length) {
      recFilter.$or.push({ city: { $in: profile.serviceAreas } });
    }
  }
  const recommended = await Requirement.find(recFilter)
    .populate('category', 'name slug icon')
    .populate('customer', 'name city')
    .sort({ endsAt: 1 })
    .limit(6);

  // Earnings chart by month/order
  const earningsChart = orders
    .slice(0, 8)
    .reverse()
    .map((o) => ({
      name: o.orderNumber,
      earnings: o.netProviderAmount || o.agreedAmount,
      gross: o.agreedAmount,
    }));

  return sendResponse(res, 200, 'Provider dashboard fetched.', {
    profile,
    stats: {
      activeBids: activeBids.length,
      wonJobs: wonBids.length,
      lostJobs: decidedBids.length - wonBids.length,
      winRate,
      totalEarnings,
      ratingAvg: profile?.ratingAvg || 0,
      ratingCount: profile?.ratingCount || 0,
    },
    earningsChart,
    recommendedAuctions: recommended,
    recentBids: bids.slice(0, 6),
    recentOrders: orders.slice(0, 5),
  });
});
