const Notification = require('../models/Notification');

let ioInstance = null;

function setSocketIO(io) {
  ioInstance = io;
}

function getSocketIO() {
  return ioInstance;
}

/**
 * Create an in-app notification, emit via Socket.io, and simulate email/SMS log.
 */
async function notifyUser({
  userId,
  type = 'system',
  title,
  message,
  link = '',
  meta = {},
  simulateChannel = true,
}) {
  if (!userId) return null;

  const notification = await Notification.create({
    user: userId,
    type,
    title,
    message,
    link,
    meta,
  });

  if (ioInstance) {
    ioInstance.to(`user:${userId.toString()}`).emit('notification:new', notification);
  }

  if (simulateChannel && process.env.NODE_ENV !== 'test') {
    console.log(
      `[SIMULATED NOTIFICATION -> User:${userId}] (${type}) ${title}: ${message}`
    );
  }

  return notification;
}

module.exports = { setSocketIO, getSocketIO, notifyUser };
