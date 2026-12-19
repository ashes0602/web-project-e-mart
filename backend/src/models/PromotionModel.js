const db = require('../config/db');

const createTableSQL = `
CREATE TABLE IF NOT EXISTS flash_sales (
    id SERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_flash_sale_dates CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS flash_sale_items (
    id SERIAL PRIMARY KEY,
    flash_sale_id INTEGER NOT NULL REFERENCES flash_sales(id) ON DELETE CASCADE,
    variant_id INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    flash_price NUMERIC(12,2) NOT NULL CHECK (flash_price >= 0),
    allocated_stock INTEGER NOT NULL CHECK (allocated_stock > 0),
    sold_count INTEGER NOT NULL DEFAULT 0 CHECK (sold_count >= 0),
    UNIQUE (flash_sale_id, variant_id),
    CONSTRAINT chk_flash_sold_lte_alloc CHECK (sold_count <= allocated_stock)
);

CREATE INDEX IF NOT EXISTS idx_flash_items_variant ON flash_sale_items(variant_id);

CREATE TABLE IF NOT EXISTS coupons (
    id SERIAL PRIMARY KEY,
    code VARCHAR(40) NOT NULL UNIQUE,
    vendor_id INTEGER REFERENCES vendors(id) ON DELETE CASCADE,
    discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),
    min_order_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    max_discount_amount NUMERIC(12,2),
    usage_limit INTEGER,
    used_count INTEGER NOT NULL DEFAULT 0,
    starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
`;

module.exports = {
  tables: ['flash_sales', 'flash_sale_items', 'coupons'],
  createTableSQL,
  async sync(client = db) {
    await client.query(createTableSQL);
  },
  async findActiveCouponByCode(code) {
    const { rows } = await db.query(
      `SELECT * FROM coupons WHERE UPPER(code) = UPPER($1) AND is_active = TRUE AND NOW() BETWEEN starts_at AND expires_at`,
      [code]
    );
    return rows[0] || null;
  },
};
