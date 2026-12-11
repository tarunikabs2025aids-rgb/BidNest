const Review = require('../models/Review');
const Order = require('../models/Order');
const ProviderProfile = require('../models/ProviderProfile');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');
const { notifyUser } = require('../services/notificationService');

exports.createReview = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { rating, comment } = req.body;

  const numericRating = Number(rating);
  if (!numericRating || numericRating < 1 || numericRating > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5.');
  }

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (order.status !== 'completed') {
    throw new ApiError(400, 'Reviews can only be submitted after order completion.');
  }

  const isCustomer = order.customer.toString() === req.user._id.toString();
  const isProvider = order.provider.toString() === req.user._id.toString();

  if (!isCustomer && !isProvider) {
    throw new ApiError(403, 'You are not a participant in this order.');
  }

  const reviewee = isCustomer ? order.provider : order.customer;
  const reviewerRole = isCustomer ? 'customer' : 'provider';

  const existing = await Review.findOne({ order: order._id, reviewer: req.user._id });
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this order.');
  }

  const review = await Review.create({
    order: order._id,
    requirement: order.requirement,
    reviewer: req.user._id,
    reviewee,
    reviewerRole,
    rating: numericRating,
    comment: comment || '',
  });

  // Update provider average rating if customer reviewed provider
  if (isCustomer) {
    const stats = await Review.aggregate([
      { $match: { reviewee: order.provider, reviewerRole: 'customer' } },
      {
        $group: {
          _id: '$reviewee',
          avg: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);
    if (stats.length > 0) {
      await ProviderProfile.findOneAndUpdate(
        { user: order.provider },
        {
          ratingAvg: Number(stats[0].avg.toFixed(2)),
          ratingCount: stats[0].count,
        }
      );
    }
  }

  await notifyUser({
    userId: reviewee,
    type: 'order_update',
    title: 'New Review Received',
    message: `${req.user.name} left you a ${numericRating}-star review on Order #${order.orderNumber}.`,
    link: `/orders/${order._id}`,
  });

  await review.populate('reviewer', 'name avatar role');

  return sendResponse(res, 201, 'Review submitted successfully.', review);
});
