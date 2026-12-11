const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Requirement = require('../models/Requirement');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');
const { notifyUser, getSocketIO } = require('../services/notificationService');

exports.listConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate('requirement', 'title status lowestBidAmount')
    .populate('participants', 'name email avatar role city')
    .sort({ lastMessageAt: -1 });

  const formatted = conversations.map((c) => {
    const obj = c.toObject();
    obj.unreadCount = c.unreadCounts?.get(req.user._id.toString()) || 0;
    obj.otherParticipant = obj.participants.find(
      (p) => p._id.toString() !== req.user._id.toString()
    );
    return obj;
  });

  return sendResponse(res, 200, 'Conversations fetched.', formatted);
});

exports.getOrCreateConversation = asyncHandler(async (req, res) => {
  const { requirementId, participantId } = req.body;
  if (!requirementId || !participantId) {
    throw new ApiError(400, 'requirementId and participantId are required.');
  }

  if (participantId === req.user._id.toString()) {
    throw new ApiError(400, 'Cannot start conversation with yourself.');
  }

  const requirement = await Requirement.findById(requirementId);
  if (!requirement) throw new ApiError(404, 'Requirement not found.');

  let conv = await Conversation.findOne({
    requirement: requirementId,
    participants: { $all: [req.user._id, participantId] },
  })
    .populate('requirement', 'title status lowestBidAmount')
    .populate('participants', 'name email avatar role city');

  if (!conv) {
    conv = await Conversation.create({
      requirement: requirementId,
      participants: [req.user._id, participantId],
      unreadCounts: { [req.user._id.toString()]: 0, [participantId.toString()]: 0 },
    });
    await conv.populate('requirement', 'title status lowestBidAmount');
    await conv.populate('participants', 'name email avatar role city');
  }

  return sendResponse(res, 200, 'Conversation ready.', conv);
});

exports.getMessages = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const conv = await Conversation.findById(id);
  if (!conv) throw new ApiError(404, 'Conversation not found.');

  const isParticipant = conv.participants.some((p) => p.toString() === req.user._id.toString());
  if (!isParticipant && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized.');
  }

  // Mark unread as 0 for current user
  conv.unreadCounts.set(req.user._id.toString(), 0);
  await conv.save();

  const messages = await Message.find({ conversation: id })
    .populate('sender', 'name avatar role')
    .sort({ createdAt: 1 })
    .limit(200);

  return sendResponse(res, 200, 'Messages fetched.', messages);
});

exports.sendMessage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { text } = req.body;

  if (!text || !text.trim()) {
    throw new ApiError(400, 'Message text cannot be empty.');
  }

  const conv = await Conversation.findById(id);
  if (!conv) throw new ApiError(404, 'Conversation not found.');

  const isParticipant = conv.participants.some((p) => p.toString() === req.user._id.toString());
  if (!isParticipant) {
    throw new ApiError(403, 'Not authorized to message in this conversation.');
  }

  const message = await Message.create({
    conversation: id,
    sender: req.user._id,
    text: text.trim(),
    readBy: [req.user._id],
  });
  await message.populate('sender', 'name avatar role');

  conv.lastMessage = text.trim().slice(0, 140);
  conv.lastMessageAt = new Date();

  const otherId = conv.participants.find((p) => p.toString() !== req.user._id.toString());
  if (otherId) {
    const currentUnread = conv.unreadCounts.get(otherId.toString()) || 0;
    conv.unreadCounts.set(otherId.toString(), currentUnread + 1);
  }
  await conv.save();

  const io = getSocketIO();
  if (io) {
    io.to(`chat:${id}`).emit('chat:message', message);
    if (otherId) {
      io.to(`user:${otherId.toString()}`).emit('chat:conversation_updated', {
        conversationId: id,
        lastMessage: conv.lastMessage,
        lastMessageAt: conv.lastMessageAt,
      });
    }
  }

  if (otherId) {
    await notifyUser({
      userId: otherId,
      type: 'new_message',
      title: `New message from ${req.user.name}`,
      message: text.trim().slice(0, 100),
      link: `/messages?conversation=${id}`,
    });
  }

  return sendResponse(res, 201, 'Message sent.', message);
});
