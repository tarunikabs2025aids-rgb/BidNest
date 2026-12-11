const Dispute = require('../models/Dispute');
const Order = require('../models/Order');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');
const { notifyUser } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');

exports.createDispute = asyncHandler(async (req, res) => {
  const { orderId, reason, description } = req.body;
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');

  const isCustomer = order.customer.toString() === req.user._id.toString();
  const isProvider = order.provider.toString() === req.user._id.toString();
  if (!isCustomer && !isProvider) {
    throw new ApiError(403, 'Not authorized to raise a dispute on this order.');
  }

  const againstUser = isCustomer ? order.provider : order.customer;

  const dispute = await Dispute.create({
    order: order._id,
    requirement: order.requirement,
    raisedBy: req.user._id,
    againstUser,
    reason,
    description,
  });

  order.status = 'disputed';
  await order.save();

  await notifyUser({
    userId: againstUser,
    type: 'dispute_update',
    title: 'Dispute Raised on Order',
    message: `A dispute was opened on Order #${order.orderNumber}: ${reason}`,
    link: `/orders/${order._id}`,
  });

  await logAudit({
    actor: req.user._id,
    action: 'DISPUTE_CREATED',
    targetType: 'Dispute',
    targetId: dispute._id,
    details: { orderNumber: order.orderNumber, reason },
    ip: req.ip,
  });

  return sendResponse(res, 201, 'Dispute submitted for admin review.', dispute);
});

exports.listMyDisputes = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? {}
      : { $or: [{ raisedBy: req.user._id }, { againstUser: req.user._id }] };

  const disputes = await Dispute.find(filter)
    .populate('order', 'orderNumber agreedAmount status')
    .populate('requirement', 'title')
    .populate('raisedBy', 'name email role')
    .populate('againstUser', 'name email role')
    .sort({ createdAt: -1 });

  return sendResponse(res, 200, 'Disputes fetched.', disputes);
});

exports.resolveDispute = asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body;
  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) throw new ApiError(404, 'Dispute not found.');

  dispute.status = status || 'resolved';
  if (adminNotes !== undefined) dispute.adminNotes = adminNotes;
  if (['resolved', 'dismissed'].includes(dispute.status)) {
    dispute.resolvedBy = req.user._id;
    dispute.resolvedAt = new Date();
  }
  await dispute.save();

  const order = await Order.findById(dispute.order);
  if (order && dispute.status === 'resolved' && order.status === 'disputed') {
    order.status = order.escrowStatus === 'released' ? 'completed' : 'in_progress';
    await order.save();
  }

  for (const uid of [dispute.raisedBy, dispute.againstUser]) {
    await notifyUser({
      userId: uid,
      type: 'dispute_update',
      title: 'Dispute Updated by Admin',
      message: `Dispute status is now "${dispute.status}". ${adminNotes || ''}`,
      link: `/orders/${dispute.order}`,
    });
  }

  await logAudit({
    actor: req.user._id,
    action: 'DISPUTE_UPDATED',
    targetType: 'Dispute',
    targetId: dispute._id,
    details: { status: dispute.status },
    ip: req.ip,
  });

  return sendResponse(res, 200, 'Dispute updated.', dispute);
});
