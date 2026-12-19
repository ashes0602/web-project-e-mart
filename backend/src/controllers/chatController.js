const chatService = require('../services/chatService');
const { asyncHandler } = require('../middleware/errorHandler');

const getOrderMessages = asyncHandler(async (req, res) => {
  const messages = await chatService.getMessages(Number(req.params.vendorOrderId), req.user);
  res.json({ success: true, data: messages });
});

const postOrderMessage = asyncHandler(async (req, res) => {
  const msg = await chatService.postMessage(
    Number(req.params.vendorOrderId),
    req.user,
    req.body.message
  );
  const io = req.app.get('io');
  if (io) {
    io.to(`order:${req.params.vendorOrderId}`).emit('chat:new_message', msg);
  }
  res.status(201).json({ success: true, data: msg });
});

module.exports = {
  getOrderMessages,
  postOrderMessage,
};
