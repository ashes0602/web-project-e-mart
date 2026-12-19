const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/db');
const { AppError } = require('./errorHandler');

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required. Provide Bearer token.', 401));
    }
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, env.jwtSecret);
    const { rows } = await db.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.avatar_url, u.is_active,
              v.id AS vendor_id, v.store_name, v.slug AS vendor_slug, v.status AS vendor_status
       FROM users u
       LEFT JOIN vendors v ON v.user_id = u.id
       WHERE u.id = $1`,
      [decoded.id]
    );
    if (!rows.length || !rows[0].is_active) {
      return next(new AppError('User account not found or deactivated.', 401));
    }
    req.user = rows[0];
    return next();
  } catch (err) {
    return next(new AppError('Invalid or expired authentication token.', 401));
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next();
    }
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, env.jwtSecret);
    const { rows } = await db.query(
      `SELECT u.id, u.full_name, u.email, u.role, u.is_active, v.id AS vendor_id, v.status AS vendor_status
       FROM users u
       LEFT JOIN vendors v ON v.user_id = u.id
       WHERE u.id = $1`,
      [decoded.id]
    );
    if (rows.length && rows[0].is_active) {
      req.user = rows[0];
    }
  } catch {
    // Ignore invalid optional token
  }
  return next();
}

function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
          403
        )
      );
    }
    return next();
  };
}

module.exports = {
  signToken,
  authenticate,
  optionalAuth,
  authorizeRoles,
};
