const db = require('../config/db');

const createTableSQL = `
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(40) NOT NULL UNIQUE,
    buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    shipping_address JSONB NOT NULL,
    delivery_option VARCHAR(20) NOT NULL DEFAULT 'standard'
        CHECK (delivery_option IN ('standard', 'express', 'same_day')),
    shipping_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
    coupon_id INTEGER REFERENCES coupons(id) ON DELETE SET NULL,
    coupon_code VARCHAR(40),
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    subtotal_amount NUMERIC(12,2) NOT NULL,
    tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12,2) NOT NULL,
    payment_method VARCHAR(20) NOT NULL DEFAULT 'card'
        CHECK (payment_method IN ('card', 'wallet', 'cod')),
    payment_status VARCHAR(25) NOT NULL DEFAULT 'pending'
        CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded', 'partially_refunded')),
    payment_reference VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS vendor_orders (
    id SERIAL PRIMARY KEY,
    sub_order_number VARCHAR(45) NOT NULL UNIQUE,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE RESTRICT,
    status VARCHAR(30) NOT NULL DEFAULT 'placed'
        CHECK (status IN (
            'placed', 'confirmed', 'packed', 'shipped',
            'out_for_delivery', 'delivered', 'cancelled',
            'return_requested', 'returned', 'refunded'
        )),
    subtotal_amount NUMERIC(12,2) NOT NULL,
    shipping_share NUMERIC(12,2) NOT NULL DEFAULT 0,
    discount_share NUMERIC(12,2) NOT NULL DEFAULT 0,
    commission_rate NUMERIC(5,2) NOT NULL,
    commission_amount NUMERIC(12,2) NOT NULL,
    net_vendor_earnings NUMERIC(12,2) NOT NULL,
    cancellation_reason TEXT,
    cancelled_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vendor_orders_order ON vendor_orders(order_id);
CREATE INDEX IF NOT EXISTS idx_vendor_orders_vendor ON vendor_orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_orders_status ON vendor_orders(status);

CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    vendor_order_id INTEGER NOT NULL REFERENCES vendor_orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    variant_id INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    flash_sale_item_id INTEGER REFERENCES flash_sale_items(id) ON DELETE SET NULL,
    product_title VARCHAR(200) NOT NULL,
    variant_name VARCHAR(120) NOT NULL,
    sku VARCHAR(80) NOT NULL,
    unit_price NUMERIC(12,2) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    line_total NUMERIC(12,2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_vo ON order_items(vendor_order_id);

CREATE TABLE IF NOT EXISTS order_status_history (
    id SERIAL PRIMARY KEY,
    vendor_order_id INTEGER NOT NULL REFERENCES vendor_orders(id) ON DELETE CASCADE,
    previous_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    actor_role VARCHAR(20),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_history_vo ON order_status_history(vendor_order_id);

CREATE TABLE IF NOT EXISTS shipments (
    id SERIAL PRIMARY KEY,
    vendor_order_id INTEGER NOT NULL UNIQUE REFERENCES vendor_orders(id) ON DELETE CASCADE,
    carrier VARCHAR(80) NOT NULL,
    tracking_number VARCHAR(100) NOT NULL,
    tracking_url TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'label_created'
        CHECK (status IN ('label_created', 'in_transit', 'out_for_delivery', 'delivered', 'exception')),
    estimated_delivery TIMESTAMPTZ,
    shipped_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

module.exports = {
  tables: ['orders', 'vendor_orders', 'order_items', 'order_status_history', 'shipments'],
  createTableSQL,
  async sync(client = db) {
    await client.query(createTableSQL);
  },
  async findByOrderNumber(orderNumber) {
    const { rows } = await db.query(`SELECT * FROM orders WHERE order_number = $1`, [orderNumber]);
    return rows[0] || null;
  },
};
