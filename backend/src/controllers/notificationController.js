const db = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

const listMyNotifications = asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30`,
    [req.user.id]
  );
  const unreadCount = rows.filter((n) => !n.is_read).length;
  res.json({ success: true, data: { items: rows, unreadCount } });
});

const markRead = asyncHandler(async (req, res) => {
  await db.query(
    `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2`,
    [Number(req.params.id), req.user.id]
  );
  res.json({ success: true });
});

const markAllRead = asyncHandler(async (req, res) => {
  await db.query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1`, [req.user.id]);
  res.json({ success: true });
});

module.exports = {
  listMyNotifications,
  markRead,
  markAllRead,
};
