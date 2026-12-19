const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { logAudit } = require('./auditService');

async function listActiveFlashSales() {
  const { rows: sales } = await db.query(
    `SELECT * FROM flash_sales
     WHERE is_active = TRUE AND ends_at > NOW()
     ORDER BY starts_at ASC`
  );
  if (!sales.length) return [];

  const saleIds = sales.map((s) => s.id);
  const { rows: items } = await db.query(
    `SELECT fsi.*, (fsi.allocated_stock - fsi.sold_count)::int AS remaining_stock,
            pv.sku, pv.variant_name, pv.price AS regular_price,
            p.id AS product_id, p.title AS product_title, p.slug AS product_slug,
            v.store_name AS vendor_name,
            (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS image_url
     FROM flash_sale_items fsi
     JOIN product_variants pv ON pv.id = fsi.variant_id
     JOIN products p ON p.id = pv.product_id
     JOIN vendors v ON v.id = p.vendor_id
     WHERE fsi.flash_sale_id = ANY($1::int[])
     ORDER BY fsi.id ASC`,
    [saleIds]
  );

  const bySale = new Map();
  for (const item of items) {
    if (!bySale.has(item.flash_sale_id)) bySale.set(item.flash_sale_id, []);
    bySale.get(item.flash_sale_id).push(item);
  }

  return sales.map((s) => ({
    ...s,
    items: bySale.get(s.id) || [],
  }));
}

async function createFlashSale(actor, { title, description, starts_at, ends_at, items = [] }) {
  if (new Date(ends_at) <= new Date(starts_at)) {
    throw new AppError('Flash sale end time must be after start time.', 400);
  }
  return db.withTransaction(async (client) => {
    const fsRes = await client.query(
      `INSERT INTO flash_sales (title, description, starts_at, ends_at, is_active, created_by)
       VALUES ($1, $2, $3, $4, TRUE, $5)
       RETURNING *`,
      [title, description || '', starts_at, ends_at, actor.id]
    );
    const sale = fsRes.rows[0];

    for (const item of items) {
      await client.query(
        `INSERT INTO flash_sale_items (flash_sale_id, variant_id, flash_price, allocated_stock)
         VALUES ($1, $2, $3, $4)`,
        [sale.id, Number(item.variant_id), Number(item.flash_price), Number(item.allocated_stock)]
      );
    }

    await logAudit(
      {
        actorId: actor.id,
        actorRole: actor.role,
        action: 'FLASH_SALE_CREATED',
        entityType: 'flash_sale',
        entityId: sale.id,
        newValues: { title, itemsCount: items.length },
      },
      client
    );
    return sale;
  });
}

async function addItemToFlashSale(flashSaleId, actor, { variant_id, flash_price, allocated_stock }) {
  const vCheck = await db.query(
    `SELECT pv.id, pv.stock_quantity, p.vendor_id
     FROM product_variants pv
     JOIN products p ON p.id = pv.product_id
     WHERE pv.id = $1`,
    [variant_id]
  );
  if (!vCheck.rows.length) throw new AppError('Variant not found.', 404);
  if (actor.role === 'vendor' && vCheck.rows[0].vendor_id !== actor.vendor_id) {
    throw new AppError('Vendors can only add their own variants to flash sales.', 403);
  }
  if (Number(allocated_stock) > vCheck.rows[0].stock_quantity) {
    throw new AppError('Allocated flash-sale stock cannot exceed variant stock.', 400);
  }
  const { rows } = await db.query(
    `INSERT INTO flash_sale_items (flash_sale_id, variant_id, flash_price, allocated_stock)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (flash_sale_id, variant_id)
     DO UPDATE SET flash_price = EXCLUDED.flash_price, allocated_stock = EXCLUDED.allocated_stock
     RETURNING *`,
    [flashSaleId, variant_id, Number(flash_price), Number(allocated_stock)]
  );
  return rows[0];
}

module.exports = {
  listActiveFlashSales,
  createFlashSale,
  addItemToFlashSale,
};
