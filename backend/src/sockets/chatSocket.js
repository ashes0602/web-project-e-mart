const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/db');
const chatService = require('../services/chatService');
const { setNotificationIO } = require('../services/notificationService');

function initChatSocket(io) {
  setNotificationIO(io);

  io.use(async (socket, next) => {
    try {
      await db.initializeDatabase();
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication token required'));
      const decoded = jwt.verify(token, env.jwtSecret);
      const { rows } = await db.query(
        `SELECT u.id, u.full_name, u.email, u.role, v.id AS vendor_id
         FROM users u
         LEFT JOIN vendors v ON v.user_id = u.id
         WHERE u.id = $1 AND u.is_active = TRUE`,
        [decoded.id]
      );
      if (!rows.length) return next(new Error('User not found'));
      socket.user = rows[0];
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    // Join user & role rooms for real-time notifications and live dashboard updates
    socket.join(`user:${socket.user.id}`);
    socket.join(`role:${socket.user.role}`);

    socket.on('chat:join', async ({ vendorOrderId }, ack) => {
      try {
        await chatService.verifyChatAccess(Number(vendorOrderId), socket.user);
        socket.join(`order:${vendorOrderId}`);
        if (ack) ack({ ok: true });
      } catch (err) {
        if (ack) ack({ ok: false, error: err.message });
      }
    });

    socket.on('chat:send', async ({ vendorOrderId, message }, ack) => {
      try {
        const saved = await chatService.postMessage(Number(vendorOrderId), socket.user, message);
        io.to(`order:${vendorOrderId}`).emit('chat:new_message', saved);
        if (ack) ack({ ok: true, message: saved });
      } catch (err) {
        if (ack) ack({ ok: false, error: err.message });
      }
    });
  });
}

module.exports = { initChatSocket };
