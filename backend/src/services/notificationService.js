const db = require('../config/db');

async function createNotification(
  { userId, type, title, message, link = null },
  client = db
) {
  if (!userId) return null;
  const { rows } = await client.query(
    `INSERT INTO notifications (user_id, type, title, message, link)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [userId, type, title, message, link]
  );
  return rows[0];
}

async function notifyLowStockIfNeeded(variantId, client = db) {
  const { rows } = await client.query(
    `SELECT pv.id, pv.sku, pv.variant_name, pv.stock_quantity, pv.reserved_quantity,
            pv.low_stock_threshold, p.title AS product_title, v.user_id AS vendor_user_id
     FROM product_variants pv
     JOIN products p ON p.id = pv.product_id
     JOIN vendors v ON v.id = p.vendor_id
     WHERE pv.id = $1`,
    [variantId]
  );
  if (!rows.length) return;
  const item = rows[0];
  const available = item.stock_quantity - item.reserved_quantity;
  if (available <= item.low_stock_threshold) {
    await createNotification(
      {
        userId: item.vendor_user_id,
        type: 'low_stock',
        title: `Low Stock Alert: ${item.product_title}`,
        message: `Variant "${item.variant_name}" (SKU: ${item.sku}) has only ${available} unit(s) available (threshold: ${item.low_stock_threshold}).`,
        link: '/vendor/dashboard',
      },
      client
    );
  }
}

module.exports = {
  createNotification,
  notifyLowStockIfNeeded,
};
