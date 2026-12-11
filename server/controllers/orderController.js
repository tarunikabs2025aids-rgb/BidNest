const crypto = require('crypto');
const Order = require('../models/Order');
const Requirement = require('../models/Requirement');
const ProviderProfile = require('../models/ProviderProfile');
const Transaction = require('../models/Transaction');
const Review = require('../models/Review');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');
const { notifyUser } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');

exports.listOrders = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (req.user.role === 'customer') filter.customer = req.user._id;
  else if (req.user.role === 'provider') filter.provider = req.user._id;

  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('requirement', 'title city category budgetMax status')
      .populate('customer', 'name email city avatar phone')
      .populate('provider', 'name email city avatar phone')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'Orders fetched.', orders, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

exports.getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate({
      path: 'requirement',
      populate: { path: 'category', select: 'name slug icon' },
    })
    .populate('bid')
    .populate('customer', 'name email city avatar phone address')
    .populate('provider', 'name email city avatar phone address');

  if (!order) throw new ApiError(404, 'Order not found.');

  const isParticipant =
    order.customer._id.toString() === req.user._id.toString() ||
    order.provider._id.toString() === req.user._id.toString() ||
    req.user.role === 'admin';

  if (!isParticipant) {
    throw new ApiError(403, 'Not authorized to view this order.');
  }

  const [transactions, reviews, providerProfile] = await Promise.all([
    Transaction.find({ order: order._id }).sort({ createdAt: -1 }),
    Review.find({ order: order._id }).populate('reviewer', 'name avatar role'),
    ProviderProfile.findOne({ user: order.provider._id }),
  ]);

  return sendResponse(res, 200, 'Order details fetched.', {
    order,
    transactions,
    reviews,
    providerProfile,
  });
});

exports.updateMilestone = asyncHandler(async (req, res) => {
  const { id, milestoneId } = req.params;
  const { status, note } = req.body;

  const order = await Order.findById(id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const isParticipant =
    order.provider.toString() === req.user._id.toString() ||
    order.customer.toString() === req.user._id.toString();
  if (!isParticipant) throw new ApiError(403, 'Not authorized.');

  const milestone = order.milestones.id(milestoneId);
  if (!milestone) throw new ApiError(404, 'Milestone not found.');

  if (status) milestone.status = status;
  if (note !== undefined) milestone.note = note;
  milestone.updatedAt = new Date();

  if (order.status === 'awarded' && status === 'in_progress') {
    order.status = 'in_progress';
  }
  if (status === 'completed' && order.status === 'awarded') {
    order.status = 'in_progress';
  }

  await order.save();

  const recipient =
    req.user._id.toString() === order.provider.toString() ? order.customer : order.provider;
  await notifyUser({
    userId: recipient,
    type: 'order_update',
    title: 'Order Milestone Updated',
    message: `Milestone "${milestone.title}" on Order #${order.orderNumber} marked as ${milestone.status.replace('_', ' ')}.`,
    link: `/orders/${order._id}`,
  });

  return sendResponse(res, 200, 'Milestone updated.', order);
});

exports.startWork = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (
    order.provider.toString() !== req.user._id.toString() &&
    order.customer.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'Not authorized.');
  }

  order.status = 'in_progress';
  await order.save();

  await notifyUser({
    userId: req.user._id.toString() === order.provider.toString() ? order.customer : order.provider,
    type: 'order_update',
    title: 'Work Started',
    message: `Order #${order.orderNumber} is now In Progress.`,
    link: `/orders/${order._id}`,
  });

  return sendResponse(res, 200, 'Order marked In Progress.', order);
});

exports.payEscrow = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (order.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the customer can fund escrow.');
  }
  if (order.escrowStatus !== 'unpaid') {
    throw new ApiError(400, `Escrow is already ${order.escrowStatus}.`);
  }

  order.escrowStatus = 'held';
  if (order.status === 'awarded') order.status = 'in_progress';
  await order.save();

  const ref = `ESC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const txn = await Transaction.create({
    order: order._id,
    user: req.user._id,
    type: 'escrow_deposit',
    amount: order.agreedAmount,
    status: 'completed',
    referenceId: ref,
    description: `Simulated escrow deposit for Order #${order.orderNumber}`,
  });

  console.log(`[SIMULATED PAYMENT] Escrow deposit of ₹${order.agreedAmount} for Order #${order.orderNumber} (Ref: ${ref})`);

  await notifyUser({
    userId: order.provider,
    type: 'escrow_update',
    title: 'Escrow Funded!',
    message: `Customer deposited ₹${order.agreedAmount.toLocaleString('en-IN')} into BidNest Escrow for Order #${order.orderNumber}.`,
    link: `/orders/${order._id}`,
  });

  await logAudit({
    actor: req.user._id,
    action: 'ESCROW_FUNDED',
    targetType: 'Order',
    targetId: order._id,
    details: { amount: order.agreedAmount, ref },
    ip: req.ip,
  });

  return sendResponse(res, 200, 'Escrow payment successful (simulated).', { order, transaction: txn });
});

exports.releaseEscrow = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (
    order.customer.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'Only the customer or admin can release escrow.');
  }

  if (order.escrowStatus === 'released') {
    throw new ApiError(400, 'Escrow has already been released.');
  }

  // Allow completion even if customer skipped simulated deposit, or handle held -> released
  const wasHeld = order.escrowStatus === 'held';
  order.escrowStatus = 'released';
  order.status = 'completed';
  order.completedAt = new Date();
  order.milestones.forEach((m) => {
    m.status = 'completed';
    m.updatedAt = new Date();
  });
  await order.save();

  await Requirement.findByIdAndUpdate(order.requirement, { status: 'completed' });

  await ProviderProfile.findOneAndUpdate(
    { user: order.provider },
    { $inc: { completedJobs: 1, totalEarnings: order.netProviderAmount } }
  );

  const ref = `REL-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const txn = await Transaction.create({
    order: order._id,
    user: order.provider,
    type: 'escrow_release',
    amount: order.netProviderAmount,
    status: 'completed',
    referenceId: ref,
    description: `Simulated escrow payout (${wasHeld ? 'from escrow' : 'direct completion'}) for Order #${order.orderNumber}`,
  });

  if (order.commissionAmount > 0) {
    await Transaction.create({
      order: order._id,
      user: order.provider,
      type: 'commission',
      amount: order.commissionAmount,
      status: 'completed',
      referenceId: `COM-${ref}`,
      description: `BidNest platform fee (${order.commissionPercent}%) on Order #${order.orderNumber}`,
    });
  }

  console.log(`[SIMULATED PAYOUT] Released ₹${order.netProviderAmount} to Provider for Order #${order.orderNumber}`);

  await notifyUser({
    userId: order.provider,
    type: 'escrow_update',
    title: 'Job Completed & Payment Released!',
    message: `₹${order.netProviderAmount.toLocaleString('en-IN')} has been released for Order #${order.orderNumber}.`,
    link: `/orders/${order._id}`,
  });

  await logAudit({
    actor: req.user._id,
    action: 'ORDER_COMPLETED_ESCROW_RELEASED',
    targetType: 'Order',
    targetId: order._id,
    details: { netProviderAmount: order.netProviderAmount, ref },
    ip: req.ip,
  });

  return sendResponse(res, 200, 'Order marked completed and escrow released!', { order, transaction: txn });
});

exports.getMyTransactions = asyncHandler(async (req, res) => {
  const txns = await Transaction.find({ user: req.user._id })
    .populate('order', 'orderNumber agreedAmount status')
    .sort({ createdAt: -1 })
    .limit(50);

  return sendResponse(res, 200, 'Transactions fetched.', txns);
});
