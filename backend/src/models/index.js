const { Client } = require('pg');
const env = require('../config/env');
const db = require('../config/db');
const UserModel = require('./UserModel');
const VendorModel = require('./VendorModel');
const CatalogModel = require('./CatalogModel');
const PromotionModel = require('./PromotionModel');
const CartWishlistModel = require('./CartWishlistModel');
const OrderModel = require('./OrderModel');
const FulfillmentSupportModel = require('./FulfillmentSupportModel');
const EngagementModel = require('./EngagementModel');
const { seed } = require('../db/seed');

const ORDERED_MODELS = [
  UserModel,
  VendorModel,
  CatalogModel,
  PromotionModel,
  CartWishlistModel,
  OrderModel,
  FulfillmentSupportModel,
  EngagementModel,
];

/**
 * Ensure the target PostgreSQL database exists before syncing models.
 */
async function ensureDatabaseExists() {
  const parsed = new URL(env.databaseUrl);
  const dbName = parsed.pathname.replace(/^\//, '');
  if (!dbName) return;

  const adminUrl = new URL(env.databaseUrl);
  adminUrl.pathname = '/postgres';

  const client = new Client({ connectionString: adminUrl.toString() });
  try {
    await client.connect();
    const res = await client.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);
    if (!res.rows.length) {
      const safeIdent = `"${dbName.replace(/"/g, '""')}"`;
      await client.query(`CREATE DATABASE ${safeIdent}`);
      console.log(`Created PostgreSQL database "${dbName}".`);
    }
  } catch (err) {
    // If user lacks CREATEDB or postgres db isn't reachable directly, continue to target db sync
    console.warn(`Database existence check skipped/warning: ${err.message}`);
  } finally {
    await client.end().catch(() => {});
  }
}

/**
 * Create all PostgreSQL tables, constraints, and indexes via the model layer.
 */
async function syncDatabase({ seedIfEmpty = false } = {}) {
  await ensureDatabaseExists();
  for (const model of ORDERED_MODELS) {
    await model.sync(db);
  }
  console.log(
    `Synced ${ORDERED_MODELS.reduce((sum, m) => sum + m.tables.length, 0)} PostgreSQL tables via models.`
  );

  if (seedIfEmpty) {
    const { rows } = await db.query(`SELECT COUNT(*)::int AS cnt FROM users`);
    if (rows[0].cnt === 0) {
      await seed();
    }
  }
}

module.exports = {
  UserModel,
  VendorModel,
  CatalogModel,
  PromotionModel,
  CartWishlistModel,
  OrderModel,
  FulfillmentSupportModel,
  EngagementModel,
  ORDERED_MODELS,
  syncDatabase,
};
