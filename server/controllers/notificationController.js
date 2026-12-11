const Notification = require('../models/Notification');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');

exports.listNotifications = asyncHandler(async (req, res) => {
  const { page = 1, limit = 25, unreadOnly } = req.query;
  const filter = { user: req.user._id };
  if (unreadOnly === 'true') filter.isRead = false;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  return sendResponse(res, 200, 'Notifications fetched.', notifications, {
    page: pageNum,
    limit: limitNum,
    total,
    unreadCount,
    totalPages: Math.ceil(total / limitNum),
  });
});

exports.markRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!notif) throw new ApiError(404, 'Notification not found.');
  return sendResponse(res, 200, 'Notification marked as read.', notif);
});

exports.markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  return sendResponse(res, 200, 'All notifications marked as read.', null);
});
