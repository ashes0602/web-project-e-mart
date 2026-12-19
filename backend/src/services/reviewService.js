const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { logAudit } = require('./auditService');

async function getProductReviews(productId, includeHidden = false) {
  const filter = includeHidden ? '' : `AND r.moderation_status = 'published'`;
  const { rows } = await db.query(
    `SELECT r.*, u.full_name AS buyer_name
     FROM reviews r
     JOIN users u ON u.id = r.buyer_id
     WHERE r.product_id = $1 ${filter}
     ORDER BY r.created_at DESC`,
    [productId]
  );
  return rows;
}

async function listAllReviewsForModeration() {
  const { rows } = await db.query(
    `SELECT r.*, u.full_name AS buyer_name, p.title AS product_title
     FROM reviews r
     JOIN users u ON u.id = r.buyer_id
     JOIN products p ON p.id = r.product_id
     ORDER BY r.created_at DESC`
  );
  return rows;
}

async function createVerifiedReview(buyerId, { product_id, rating, title, comment }) {
  return db.withTransaction(async (client) => {
    // Enforce verified purchase: buyer must have a delivered vendor_order containing this product
    const purchaseCheck = await client.query(
      `SELECT vo.id AS vendor_order_id
       FROM vendor_orders vo
       JOIN orders o ON o.id = vo.order_id
       JOIN order_items oi ON oi.vendor_order_id = vo.id
       WHERE o.buyer_id = $1
         AND oi.product_id = $2
         AND vo.status = 'delivered'
       ORDER BY vo.created_at DESC
       LIMIT 1`,
      [buyerId, product_id]
    );
    if (!purchaseCheck.rows.length) {
      throw new AppError(
        'Verified purchase required: you can only review products from delivered orders.',
        403
      );
    }

    const vendorOrderId = purchaseCheck.rows[0].vendor_order_id;
    const { rows } = await client.query(
      `INSERT INTO reviews (product_id, buyer_id, vendor_order_id, rating, title, comment, is_verified_purchase)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)
       RETURNING *`,
      [product_id, buyerId, vendorOrderId, Number(rating), title || '', comment]
    );

    await recalcProductRating(product_id, client);
    return rows[0];
  });
}

async function recalcProductRating(productId, client = db) {
  await client.query(
    `UPDATE products
     SET avg_rating = COALESCE((
           SELECT ROUND(AVG(rating)::numeric, 2)
           FROM reviews WHERE product_id = $1 AND moderation_status = 'published'
         ), 0),
         review_count = (
           SELECT COUNT(*)::int
           FROM reviews WHERE product_id = $1 AND moderation_status = 'published'
         ),
         updated_at = NOW()
     WHERE id = $1`,
    [productId]
  );
}

async function moderateReview(reviewId, { moderationStatus, actorId, actorRole }) {
  if (!['published', 'flagged', 'hidden'].includes(moderationStatus)) {
    throw new AppError('Invalid review moderation status.', 400);
  }
  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE reviews SET moderation_status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [moderationStatus, reviewId]
    );
    if (!rows.length) throw new AppError('Review not found.', 404);
    await recalcProductRating(rows[0].product_id, client);
    await logAudit(
      {
        actorId,
        actorRole,
        action: `REVIEW_${moderationStatus.toUpperCase()}`,
        entityType: 'review',
        entityId: reviewId,
        newValues: { moderationStatus },
      },
      client
    );
    return rows[0];
  });
}

module.exports = {
  getProductReviews,
  listAllReviewsForModeration,
  createVerifiedReview,
  moderateReview,
};
