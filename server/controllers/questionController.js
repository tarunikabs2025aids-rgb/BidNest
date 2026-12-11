const Question = require('../models/Question');
const Requirement = require('../models/Requirement');
const { ApiError, sendResponse, asyncHandler } = require('../utils/apiResponse');
const { notifyUser, getSocketIO } = require('../services/notificationService');

exports.askQuestion = asyncHandler(async (req, res) => {
  const { requirementId } = req.params;
  const { question } = req.body;

  if (!question || !question.trim()) {
    throw new ApiError(400, 'Question text is required.');
  }

  const requirement = await Requirement.findById(requirementId);
  if (!requirement) throw new ApiError(404, 'Requirement not found.');

  if (requirement.customer.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot ask a question on your own requirement.');
  }

  const q = await Question.create({
    requirement: requirementId,
    askedBy: req.user._id,
    question: question.trim(),
  });
  await q.populate('askedBy', 'name role avatar');

  await notifyUser({
    userId: requirement.customer,
    type: 'question_asked',
    title: 'New Clarification Question',
    message: `A provider asked a question on "${requirement.title}".`,
    link: `/auctions/${requirement._id}`,
  });

  const io = getSocketIO();
  if (io) {
    io.to(`auction:${requirementId}`).emit('question:new', q);
  }

  return sendResponse(res, 201, 'Question posted.', q);
});

exports.answerQuestion = asyncHandler(async (req, res) => {
  const { questionId } = req.params;
  const { answer } = req.body;

  if (!answer || !answer.trim()) {
    throw new ApiError(400, 'Answer text is required.');
  }

  const q = await Question.findById(questionId);
  if (!q) throw new ApiError(404, 'Question not found.');

  const requirement = await Requirement.findById(q.requirement);
  if (!requirement) throw new ApiError(404, 'Requirement not found.');

  if (requirement.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the requirement owner can answer questions.');
  }

  q.answer = answer.trim();
  q.answeredBy = req.user._id;
  q.answeredAt = new Date();
  await q.save();
  await q.populate('askedBy', 'name role avatar');
  await q.populate('answeredBy', 'name role avatar');

  await notifyUser({
    userId: q.askedBy._id,
    type: 'question_answered',
    title: 'Your Question Was Answered',
    message: `The customer answered your question on "${requirement.title}".`,
    link: `/auctions/${requirement._id}`,
  });

  const io = getSocketIO();
  if (io) {
    io.to(`auction:${requirement._id}`).emit('question:answered', q);
  }

  return sendResponse(res, 200, 'Answer posted.', q);
});
