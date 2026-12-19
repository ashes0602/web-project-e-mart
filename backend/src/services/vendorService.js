const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { logAudit } = require('./auditService');
const { createNotification } = require('./notificationService');

async function listVendors({ status, search }) {
  const params = [];
  const where = [];
  if (status) {
    params.push(status);
    where.push(`v.status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    where.push(`(v.store_name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const { rows } = await db.query(
    `SELECT v.*, u.full_name AS owner_name, u.email AS owner_email, u.phone AS owner_phone,
            (SELECT COUNT(*)::int FROM products p WHERE p.vendor_id = v.id AND p.is_active = TRUE) AS product_count,
            COALESCE((SELECT ROUND(AVG(p.avg_rating), 2) FROM products p WHERE p.vendor_id = v.id AND p.review_count > 0), 0) AS store_rating
     FROM vendors v
     JOIN users u ON u.id = v.user_id
     ${whereSql}
     ORDER BY v.created_at DESC`,
    params
  );
  return rows;
}

async function getVendorStorefront(slugOrId) {
  const isNumeric = /^\d+$/.test(String(slugOrId));
  const { rows } = await db.query(
    `SELECT v.*, u.full_name AS owner_name,
            (SELECT COUNT(*)::int FROM products p WHERE p.vendor_id = v.id AND p.is_active = TRUE AND p.moderation_status = 'approved') AS product_count,
            COALESCE((SELECT ROUND(AVG(p.avg_rating), 2) FROM products p WHERE p.vendor_id = v.id AND p.review_count > 0), 4.7) AS store_rating,
            (SELECT COUNT(*)::int FROM vendor_orders vo WHERE vo.vendor_id = v.id AND vo.status = 'delivered') AS fulfilled_orders
     FROM vendors v
     JOIN users u ON u.id = v.user_id
     WHERE ${isNumeric ? 'v.id = $1' : 'v.slug = $1'}`,
    [slugOrId]
  );
  if (!rows.length) throw new AppError('Vendor storefront not found.', 404);
  return rows[0];
}

async function getMyVendorProfile(userId) {
  const { rows } = await db.query(
    `SELECT v.*,
            (SELECT json_agg(h ORDER BY h.created_at DESC)
             FROM (
               SELECT vah.*, u.full_name AS actor_name
               FROM vendor_approval_history vah
               LEFT JOIN users u ON u.id = vah.changed_by
               WHERE vah.vendor_id = v.id
               ORDER BY vah.created_at DESC
             ) h) AS approval_history
     FROM vendors v
     WHERE v.user_id = $1`,
    [userId]
  );
  if (!rows.length) throw new AppError('Vendor profile not found for this user.', 404);
  return rows[0];
}

async function submitOrUpdateVendorProfile(userId, payload, verificationDocUrl = null) {
  return db.withTransaction(async (client) => {
    const existingRes = await client.query(`SELECT * FROM vendors WHERE user_id = $1`, [userId]);
    if (!existingRes.rows.length) {
      throw new AppError('Vendor record not found.', 404);
    }
    const current = existingRes.rows[0];
    const nextStatus =
      current.status === 'rejected' || current.status === 'pending' ? 'under_review' : current.status;

    const { rows } = await client.query(
      `UPDATE vendors
       SET store_name = COALESCE($1, store_name),
           description = COALESCE($2, description),
           business_reg_no = COALESCE($3, business_reg_no),
           tax_id = COALESCE($4, tax_id),
           bank_account_title = COALESCE($5, bank_account_title),
           bank_iban = COALESCE($6, bank_iban),
           logo_url = COALESCE($7, logo_url),
           banner_url = COALESCE($8, banner_url),
           verification_doc_url = COALESCE($9, verification_doc_url),
           status = $10,
           updated_at = NOW()
       WHERE id = $11
       RETURNING *`,
      [
        payload.store_name || null,
        payload.description || null,
        payload.business_reg_no || null,
        payload.tax_id || null,
        payload.bank_account_title || null,
        payload.bank_iban || null,
        payload.logo_url || null,
        payload.banner_url || null,
        verificationDocUrl,
        nextStatus,
        current.id,
      ]
    );

    if (nextStatus !== current.status) {
      await client.query(
        `INSERT INTO vendor_approval_history (vendor_id, previous_status, new_status, changed_by, note)
         VALUES ($1, $2, $3, $4, 'Vendor submitted/updated verification details for review.')`,
        [current.id, current.status, nextStatus, userId]
      );
    }

    await logAudit(
      {
        actorId: userId,
        actorRole: 'vendor',
        action: 'VENDOR_PROFILE_UPDATED',
        entityType: 'vendor',
        entityId: current.id,
        oldValues: { status: current.status },
        newValues: { status: nextStatus },
      },
      client
    );

    return rows[0];
  });
}

async function updateVendorStatus({ vendorId, newStatus, commissionRate, note, actorId, actorRole }) {
  const allowed = ['under_review', 'approved', 'rejected', 'suspended'];
  if (!allowed.includes(newStatus)) {
    throw new AppError(`Invalid vendor status. Allowed: ${allowed.join(', ')}`, 400);
  }

  return db.withTransaction(async (client) => {
    const existing = await client.query(`SELECT * FROM vendors WHERE id = $1 FOR UPDATE`, [vendorId]);
    if (!existing.rows.length) throw new AppError('Vendor not found.', 404);
    const vendor = existing.rows[0];

    const { rows } = await client.query(
      `UPDATE vendors
       SET status = $1,
           commission_rate = COALESCE($2, commission_rate),
           rejection_reason = $3,
           verified_at = CASE WHEN $1 = 'approved' THEN NOW() ELSE verified_at END,
           approved_by = CASE WHEN $1 = 'approved' THEN $4 ELSE approved_by END,
           updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [
        newStatus,
        commissionRate !== undefined && commissionRate !== null ? Number(commissionRate) : null,
        newStatus === 'rejected' || newStatus === 'suspended' ? note || 'Did not meet verification requirements' : null,
        actorId,
        vendorId,
      ]
    );

    await client.query(
      `INSERT INTO vendor_approval_history (vendor_id, previous_status, new_status, changed_by, note)
       VALUES ($1, $2, $3, $4, $5)`,
      [vendorId, vendor.status, newStatus, actorId, note || `Status updated to ${newStatus}`]
    );

    await createNotification(
      {
        userId: vendor.user_id,
        type: 'vendor_status',
        title: `Store Verification: ${newStatus.toUpperCase()}`,
        message: note || `Your vendor account status changed from ${vendor.status} to ${newStatus}.`,
        link: '/vendor/dashboard',
      },
      client
    );

    await logAudit(
      {
        actorId,
        actorRole,
        action: `VENDOR_${newStatus.toUpperCase()}`,
        entityType: 'vendor',
        entityId: vendorId,
        oldValues: { status: vendor.status, commission_rate: vendor.commission_rate },
        newValues: { status: newStatus, commission_rate: rows[0].commission_rate, note },
      },
      client
    );

    return rows[0];
  });
}

module.exports = {
  listVendors,
  getVendorStorefront,
  getMyVendorProfile,
  submitOrUpdateVendorProfile,
  updateVendorStatus,
};
