const db = require('../config/db');

const createTableSQL = `
CREATE TABLE IF NOT EXISTS return_requests (
    id SERIAL PRIMARY KEY,
    vendor_order_id INTEGER NOT NULL REFERENCES vendor_orders(id) ON DELETE CASCADE,
    buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    request_type VARCHAR(20) NOT NULL CHECK (request_type IN ('refund', 'replacement')),
    reason VARCHAR(120) NOT NULL,
    description TEXT,
    evidence_images JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(30) NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested', 'approved', 'rejected', 'item_received', 'refunded', 'replacement_shipped')),
    resolution_note TEXT,
    handled_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    refund_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_returns_vo ON return_requests(vendor_order_id);
CREATE INDEX IF NOT EXISTS idx_returns_status ON return_requests(status);

CREATE TABLE IF NOT EXISTS return_status_history (
    id SERIAL PRIMARY KEY,
    return_request_id INTEGER NOT NULL REFERENCES return_requests(id) ON DELETE CASCADE,
    previous_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS disputes (
    id SERIAL PRIMARY KEY,
    vendor_order_id INTEGER NOT NULL REFERENCES vendor_orders(id) ON DELETE CASCADE,
    return_request_id INTEGER REFERENCES return_requests(id) ON DELETE SET NULL,
    raised_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    against_vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE RESTRICT,
    category VARCHAR(80) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'under_review', 'resolved_buyer_favor', 'resolved_vendor_favor', 'closed')),
    resolution_note TEXT,
    resolved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_disputes_status ON disputes(status);

CREATE TABLE IF NOT EXISTS payout_ledger (
    id SERIAL PRIMARY KEY,
    vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    vendor_order_id INTEGER REFERENCES vendor_orders(id) ON DELETE SET NULL,
    entry_type VARCHAR(30) NOT NULL
        CHECK (entry_type IN ('credit_sale', 'debit_commission', 'debit_refund', 'payout_withdrawal')),
    amount NUMERIC(12,2) NOT NULL,
    balance_after NUMERIC(12,2) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'posted'
        CHECK (status IN ('posted', 'requested', 'processing', 'paid', 'rejected')),
    payout_reference VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payout_ledger_vendor ON payout_ledger(vendor_id);
`;

module.exports = {
  tables: ['return_requests', 'return_status_history', 'disputes', 'payout_ledger'],
  createTableSQL,
  async sync(client = db) {
    await client.query(createTableSQL);
  },
};
