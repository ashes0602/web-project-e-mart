const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { signToken } = require('../middleware/auth');
const { logAudit } = require('./auditService');

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function register({ fullName, email, password, phone, role = 'buyer', storeName, storeDescription }) {
  if (!['buyer', 'vendor'].includes(role)) {
    throw new AppError('Self-registration is only allowed for buyer or vendor roles.', 400);
  }
  if (role === 'vendor' && !storeName) {
    throw new AppError('Store name is required when registering as a vendor.', 400);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  return db.withTransaction(async (client) => {
    const existing = await client.query(`SELECT id FROM users WHERE LOWER(email) = LOWER($1)`, [email]);
    if (existing.rows.length) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const userRes = await client.query(
      `INSERT INTO users (full_name, email, password_hash, phone, role)
       VALUES ($1, LOWER($2), $3, $4, $5)
       RETURNING id, full_name, email, phone, role, avatar_url, created_at`,
      [fullName, email, passwordHash, phone || null, role]
    );
    const user = userRes.rows[0];

    let vendor = null;
    if (role === 'vendor') {
      const slug = `${slugify(storeName)}-${Date.now().toString().slice(-4)}`;
      const vRes = await client.query(
        `INSERT INTO vendors (user_id, store_name, slug, description, status)
         VALUES ($1, $2, $3, $4, 'pending')
         RETURNING id, store_name, slug, status`,
        [user.id, storeName, slug, storeDescription || '']
      );
      vendor = vRes.rows[0];
      await client.query(
        `INSERT INTO vendor_approval_history (vendor_id, previous_status, new_status, changed_by, note)
         VALUES ($1, NULL, 'pending', $2, 'Vendor registered; awaiting verification documents and approval.')`,
        [vendor.id, user.id]
      );
    }

    await logAudit(
      {
        actorId: user.id,
        actorRole: user.role,
        action: 'USER_REGISTERED',
        entityType: 'user',
        entityId: user.id,
        newValues: { email: user.email, role: user.role },
      },
      client
    );

    const token = signToken(user);
    return {
      token,
      user: {
        ...user,
        vendor_id: vendor ? vendor.id : null,
        store_name: vendor ? vendor.store_name : null,
        vendor_status: vendor ? vendor.status : null,
      },
    };
  });
}

async function login({ email, password }) {
  const { rows } = await db.query(
    `SELECT u.id, u.full_name, u.email, u.password_hash, u.phone, u.role, u.avatar_url, u.is_active,
            v.id AS vendor_id, v.store_name, v.slug AS vendor_slug, v.status AS vendor_status
     FROM users u
     LEFT JOIN vendors v ON v.user_id = u.id
     WHERE LOWER(u.email) = LOWER($1)`,
    [email]
  );
  if (!rows.length) {
    throw new AppError('Invalid email or password.', 401);
  }
  const user = rows[0];
  if (!user.is_active) {
    throw new AppError('Your account has been deactivated. Contact support.', 403);
  }
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    throw new AppError('Invalid email or password.', 401);
  }
  delete user.password_hash;
  const token = signToken(user);
  return { token, user };
}

async function getAddresses(userId) {
  const { rows } = await db.query(
    `SELECT * FROM user_addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC`,
    [userId]
  );
  return rows;
}

async function addAddress(userId, data) {
  return db.withTransaction(async (client) => {
    if (data.is_default) {
      await client.query(`UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1`, [userId]);
    }
    const { rows } = await client.query(
      `INSERT INTO user_addresses
         (user_id, label, recipient_name, phone, street_line1, street_line2, city, state, postal_code, country, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        userId,
        data.label || 'Home',
        data.recipient_name,
        data.phone,
        data.street_line1,
        data.street_line2 || null,
        data.city,
        data.state,
        data.postal_code,
        data.country || 'Pakistan',
        Boolean(data.is_default),
      ]
    );
    return rows[0];
  });
}

async function deleteAddress(userId, addressId) {
  const { rowCount } = await db.query(
    `DELETE FROM user_addresses WHERE id = $1 AND user_id = $2`,
    [addressId, userId]
  );
  if (!rowCount) throw new AppError('Address not found.', 404);
}

module.exports = {
  register,
  login,
  getAddresses,
  addAddress,
  deleteAddress,
};
