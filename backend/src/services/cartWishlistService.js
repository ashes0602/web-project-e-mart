const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');

async function getOrCreateCartId(userId, client = db) {
  const existing = await client.query(`SELECT id FROM carts WHERE user_id = $1`, [userId]);
  if (existing.rows.length) return existing.rows[0].id;
  const created = await client.query(`INSERT INTO carts (user_id) VALUES ($1) RETURNING id`, [userId]);
  return created.rows[0].id;
}

async function getCart(userId) {
  const cartId = await getOrCreateCartId(userId);
  const { rows } = await db.query(
    `SELECT ci.id, ci.variant_id, ci.quantity,
            pv.sku, pv.variant_name, pv.attributes, pv.price AS regular_price,
            (pv.stock_quantity - pv.reserved_quantity)::int AS available_stock,
            p.id AS product_id, p.title AS product_title, p.slug AS product_slug,
            v.id AS vendor_id, v.store_name AS vendor_name,
            (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS image_url,
            (SELECT json_build_object(
               'flash_sale_item_id', fsi.id,
               'flash_price', fsi.flash_price,
               'remaining', fsi.allocated_stock - fsi.sold_count,
               'ends_at', fs.ends_at
             )
             FROM flash_sale_items fsi
             JOIN flash_sales fs ON fs.id = fsi.flash_sale_id
             WHERE fsi.variant_id = pv.id
               AND fs.is_active = TRUE
               AND NOW() BETWEEN fs.starts_at AND fs.ends_at
               AND fsi.sold_count < fsi.allocated_stock
             LIMIT 1) AS active_flash_sale
     FROM cart_items ci
     JOIN product_variants pv ON pv.id = ci.variant_id
     JOIN products p ON p.id = pv.product_id
     JOIN vendors v ON v.id = p.vendor_id
     WHERE ci.cart_id = $1
     ORDER BY ci.added_at DESC`,
    [cartId]
  );

  const items = rows.map((r) => {
    const effectivePrice = r.active_flash_sale ? Number(r.active_flash_sale.flash_price) : Number(r.regular_price);
    return {
      ...r,
      effective_price: effectivePrice,
      line_total: Number((effectivePrice * r.quantity).toFixed(2)),
    };
  });
  const subtotal = Number(items.reduce((acc, i) => acc + i.line_total, 0).toFixed(2));
  return { cartId, items, subtotal };
}

async function addCartItem(userId, variantId, quantity = 1) {
  const qty = Math.max(Number(quantity) || 1, 1);
  const vRes = await db.query(
    `SELECT (stock_quantity - reserved_quantity)::int AS available FROM product_variants WHERE id = $1 AND is_active = TRUE`,
    [variantId]
  );
  if (!vRes.rows.length) throw new AppError('Product variant not found.', 404);
  if (vRes.rows[0].available < qty) {
    throw new AppError(`Only ${vRes.rows[0].available} unit(s) currently available.`, 400);
  }
  const cartId = await getOrCreateCartId(userId);
  await db.query(
    `INSERT INTO cart_items (cart_id, variant_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (cart_id, variant_id)
     DO UPDATE SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, $4)`,
    [cartId, variantId, qty, vRes.rows[0].available]
  );
  return getCart(userId);
}

async function updateCartItemQty(userId, itemId, quantity) {
  const qty = Number(quantity);
  const cartId = await getOrCreateCartId(userId);
  if (qty <= 0) {
    await db.query(`DELETE FROM cart_items WHERE id = $1 AND cart_id = $2`, [itemId, cartId]);
    return getCart(userId);
  }
  const check = await db.query(
    `SELECT (pv.stock_quantity - pv.reserved_quantity)::int AS available
     FROM cart_items ci
     JOIN product_variants pv ON pv.id = ci.variant_id
     WHERE ci.id = $1 AND ci.cart_id = $2`,
    [itemId, cartId]
  );
  if (!check.rows.length) throw new AppError('Cart item not found.', 404);
  if (qty > check.rows[0].available) {
    throw new AppError(`Requested quantity exceeds available stock (${check.rows[0].available}).`, 400);
  }
  await db.query(`UPDATE cart_items SET quantity = $1 WHERE id = $2 AND cart_id = $3`, [qty, itemId, cartId]);
  return getCart(userId);
}

async function removeCartItem(userId, itemId) {
  const cartId = await getOrCreateCartId(userId);
  await db.query(`DELETE FROM cart_items WHERE id = $1 AND cart_id = $2`, [itemId, cartId]);
  return getCart(userId);
}

async function getWishlist(userId) {
  const { rows } = await db.query(
    `SELECT w.id AS wishlist_id, w.created_at AS saved_at, p.*,
            v.store_name AS vendor_name,
            COALESCE((SELECT MIN(pv.price) FROM product_variants pv WHERE pv.product_id = p.id), 0) AS min_price,
            (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image
     FROM wishlists w
     JOIN products p ON p.id = w.product_id
     JOIN vendors v ON v.id = p.vendor_id
     WHERE w.user_id = $1
     ORDER BY w.created_at DESC`,
    [userId]
  );
  return rows;
}

async function toggleWishlist(userId, productId) {
  const existing = await db.query(
    `SELECT id FROM wishlists WHERE user_id = $1 AND product_id = $2`,
    [userId, productId]
  );
  if (existing.rows.length) {
    await db.query(`DELETE FROM wishlists WHERE id = $1`, [existing.rows[0].id]);
    return { saved: false };
  }
  await db.query(`INSERT INTO wishlists (user_id, product_id) VALUES ($1, $2)`, [userId, productId]);
  return { saved: true };
}

module.exports = {
  getCart,
  addCartItem,
  updateCartItemQty,
  removeCartItem,
  getWishlist,
  toggleWishlist,
};
