const db = require('../config/db');

const createTableSQL = `
CREATE TABLE IF NOT EXISTS vendors (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    store_name VARCHAR(150) NOT NULL UNIQUE,
    slug VARCHAR(160) NOT NULL UNIQUE,
    description TEXT,
    logo_url TEXT,
    banner_url TEXT,
    business_reg_no VARCHAR(100),
    tax_id VARCHAR(100),
    bank_account_title VARCHAR(150),
    bank_iban VARCHAR(60),
    verification_doc_url TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'suspended')),
    commission_rate NUMERIC(5,2) NOT NULL DEFAULT 10.00
        CHECK (commission_rate >= 0 AND commission_rate <= 50),
    rejection_reason TEXT,
    verified_at TIMESTAMPTZ,
    approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vendors_status ON vendors(status);
CREATE INDEX IF NOT EXISTS idx_vendors_slug ON vendors(slug);

CREATE TABLE IF NOT EXISTS vendor_approval_history (
    id SERIAL PRIMARY KEY,
    vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    previous_status VARCHAR(20),
    new_status VARCHAR(20) NOT NULL,
    changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vendor_approval_vendor ON vendor_approval_history(vendor_id);
`;

module.exports = {
  tables: ['vendors', 'vendor_approval_history'],
  createTableSQL,
  async sync(client = db) {
    await client.query(createTableSQL);
  },
  async findByUserId(userId) {
    const { rows } = await db.query(`SELECT * FROM vendors WHERE user_id = $1`, [userId]);
    return rows[0] || null;
  },
  async findById(id) {
    const { rows } = await db.query(`SELECT * FROM vendors WHERE id = $1`, [id]);
    return rows[0] || null;
  },
};
