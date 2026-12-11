const { verifyAccessToken } = require('../utils/tokens');

function initSocket(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (token) {
      try {
        const decoded = verifyAccessToken(token);
        socket.userId = decoded.id;
        socket.userRole = decoded.role;
      } catch {
        // Allow anonymous viewers on auction rooms
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    socket.on('auction:join', (requirementId) => {
      if (requirementId) {
        socket.join(`auction:${requirementId}`);
      }
    });

    socket.on('auction:leave', (requirementId) => {
      if (requirementId) {
        socket.leave(`auction:${requirementId}`);
      }
    });

    socket.on('chat:join', (conversationId) => {
      if (conversationId) {
        socket.join(`chat:${conversationId}`);
      }
    });

    socket.on('chat:leave', (conversationId) => {
      if (conversationId) {
        socket.leave(`chat:${conversationId}`);
      }
    });

    socket.on('chat:typing', ({ conversationId, userName }) => {
      if (conversationId) {
        socket.to(`chat:${conversationId}`).emit('chat:typing', {
          conversationId,
          userId: socket.userId,
          userName,
        });
      }
    });

    socket.on('chat:stop_typing', ({ conversationId }) => {
      if (conversationId) {
        socket.to(`chat:${conversationId}`).emit('chat:stop_typing', {
          conversationId,
          userId: socket.userId,
        });
      }
    });
  });
}

module.exports = { initSocket };
