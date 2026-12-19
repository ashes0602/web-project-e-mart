const db = require('../config/db');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { logAudit } = require('../services/auditService');

const listCoupons = asyncHandler(async (req, res) => {
  const params = [];
  let whereSql = '';
  if (req.user.role === 'vendor') {
    params.push(req.user.vendor_id);
    whereSql = 'WHERE c.vendor_id = $1';
  }
  const { rows } = await db.query(
    `SELECT c.*, v.store_name AS vendor_name
     FROM coupons c
     LEFT JOIN vendors v ON v.id = c.vendor_id
     ${whereSql}
     ORDER BY c.created_at DESC`,
    params
  );
  res.json({ success: true, data: rows });
});

const createCoupon = asyncHandler(async (req, res) => {
  const vendorId =
    req.user.role === 'vendor'
      ? req.user.vendor_id
      : req.body.vendor_id
      ? Number(req.body.vendor_id)
      : null;

  const {
    code,
    discount_type,
    discount_value,
    min_order_amount = 0,
    max_discount_amount = null,
    usage_limit = null,
    starts_at = new Date(),
    expires_at,
  } = req.body;

  const { rows } = await db.query(
    `INSERT INTO coupons
       (code, vendor_id, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, starts_at, expires_at)
     VALUES (UPPER($1), $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      code.trim(),
      vendorId,
      discount_type,
      Number(discount_value),
      Number(min_order_amount || 0),
      max_discount_amount ? Number(max_discount_amount) : null,
      usage_limit ? Number(usage_limit) : null,
      starts_at,
      expires_at,
    ]
  );

  await logAudit({
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'COUPON_CREATED',
    entityType: 'coupon',
    entityId: rows[0].id,
    newValues: { code: rows[0].code, discount_type, discount_value },
  });

  res.status(201).json({ success: true, data: rows[0] });
});

const toggleCoupon = asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    `UPDATE coupons SET is_active = NOT is_active WHERE id = $1 RETURNING *`,
    [Number(req.params.id)]
  );
  if (!rows.length) throw new AppError('Coupon not found.', 404);
  res.json({ success: true, data: rows[0] });
});

const listUsers = asyncHandler(async (_req, res) => {
  const { rows } = await db.query(
    `SELECT id, full_name, email, phone, role, is_active, created_at FROM users ORDER BY created_at DESC`
  );
  res.json({ success: true, data: rows });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user.id) {
    throw new AppError('You cannot deactivate your own admin account.', 400);
  }
  const { rows } = await db.query(
    `UPDATE users SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1
     RETURNING id, full_name, email, role, is_active`,
    [targetId]
  );
  if (!rows.length) throw new AppError('User not found.', 404);
  await logAudit({
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'USER_STATUS_TOGGLED',
    entityType: 'user',
    entityId: targetId,
    newValues: { is_active: rows[0].is_active },
  });
  res.json({ success: true, data: rows[0] });
});

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const createCategory = asyncHandler(async (req, res) => {
  const { name, description, parent_id } = req.body;
  const slug = slugify(name);
  const { rows } = await db.query(
    `INSERT INTO categories (name, slug, parent_id, description)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [name.trim(), slug, parent_id ? Number(parent_id) : null, description || null]
  );
  res.status(201).json({ success: true, data: rows[0] });
});

const deleteCategory = asyncHandler(async (req, res) => {
  await db.query(`DELETE FROM categories WHERE id = $1`, [Number(req.params.id)]);
  res.json({ success: true });
});

const createBrand = asyncHandler(async (req, res) => {
  const { name } = req.body;
  const { rows } = await db.query(
    `INSERT INTO brands (name, slug) VALUES ($1, $2) RETURNING *`,
    [name.trim(), slugify(name)]
  );
  res.status(201).json({ success: true, data: rows[0] });
});

const deleteBrand = asyncHandler(async (req, res) => {
  await db.query(`DELETE FROM brands WHERE id = $1`, [Number(req.params.id)]);
  res.json({ success: true });
});

const createTag = asyncHandler(async (req, res) => {
  const { name } = req.body;
  const { rows } = await db.query(
    `INSERT INTO tags (name, slug) VALUES ($1, $2) RETURNING *`,
    [name.trim(), slugify(name)]
  );
  res.status(201).json({ success: true, data: rows[0] });
});

const deleteTag = asyncHandler(async (req, res) => {
  await db.query(`DELETE FROM tags WHERE id = $1`, [Number(req.params.id)]);
  res.json({ success: true });
});

module.exports = {
  listCoupons,
  createCoupon,
  toggleCoupon,
  listUsers,
  toggleUserStatus,
  createCategory,
  deleteCategory,
  createBrand,
  deleteBrand,
  createTag,
  deleteTag,
};
