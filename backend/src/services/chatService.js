const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');

async function verifyChatAccess(vendorOrderId, user) {
  const { rows } = await db.query(
    `SELECT vo.id, vo.vendor_id, vo.sub_order_number, o.buyer_id, v.user_id AS vendor_user_id
     FROM vendor_orders vo
     JOIN orders o ON o.id = vo.order_id
     JOIN vendors v ON v.id = vo.vendor_id
     WHERE vo.id = $1`,
    [vendorOrderId]
  );
  if (!rows.length) throw new AppError('Order not found.', 404);
  const vo = rows[0];
  const allowed =
    user.role === 'admin' ||
    user.role === 'operations' ||
    (user.role === 'buyer' && vo.buyer_id === user.id) ||
    (user.role === 'vendor' && vo.vendor_id === user.vendor_id);

  if (!allowed) throw new AppError('Unauthorized to access this order chat.', 403);
  return vo;
}

async function getMessages(vendorOrderId, user) {
  await verifyChatAccess(vendorOrderId, user);
  const { rows } = await db.query(
    `SELECT cm.*, u.full_name AS sender_name
     FROM chat_messages cm
     JOIN users u ON u.id = cm.sender_id
     WHERE cm.vendor_order_id = $1
     ORDER BY cm.created_at ASC`,
    [vendorOrderId]
  );
  return rows;
}

async function postMessage(vendorOrderId, user, messageText) {
  if (!messageText || !messageText.trim()) {
    throw new AppError('Message cannot be empty.', 400);
  }
  await verifyChatAccess(vendorOrderId, user);
  const { rows } = await db.query(
    `INSERT INTO chat_messages (vendor_order_id, sender_id, sender_role, message)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [vendorOrderId, user.id, user.role, messageText.trim()]
  );
  return { ...rows[0], sender_name: user.full_name };
}

module.exports = {
  verifyChatAccess,
  getMessages,
  postMessage,
};
