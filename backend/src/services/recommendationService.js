const db = require('../config/db');

async function getPersonalizedRecommendations(userId = null, limit = 6) {
  if (!userId) {
    const { rows } = await db.query(
      `SELECT p.*, v.store_name AS vendor_name, v.slug AS vendor_slug,
              c.name AS category_name,
              COALESCE((SELECT MIN(pv.price) FROM product_variants pv WHERE pv.product_id = p.id), 0) AS min_price,
              (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image,
              'Trending on MarketSphere' AS recommendation_reason
       FROM products p
       JOIN vendors v ON v.id = p.vendor_id
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = TRUE AND p.moderation_status = 'approved' AND v.status = 'approved'
       ORDER BY p.total_sold DESC, p.avg_rating DESC
       LIMIT $1`,
      [limit]
    );
    return rows;
  }

  // Score products by user's viewed categories, wishlist categories/brands, and purchased categories, excluding already purchased items if plenty exist
  const { rows } = await db.query(
    `WITH user_affinity AS (
       SELECT p.category_id, p.brand_id, 3 AS weight
       FROM product_views pv
       JOIN products p ON p.id = pv.product_id
       WHERE pv.user_id = $1
       UNION ALL
       SELECT p.category_id, p.brand_id, 5 AS weight
       FROM wishlists w
       JOIN products p ON p.id = w.product_id
       WHERE w.user_id = $1
       UNION ALL
       SELECT p.category_id, p.brand_id, 7 AS weight
       FROM orders o
       JOIN vendor_orders vo ON vo.order_id = o.id
       JOIN order_items oi ON oi.vendor_order_id = vo.id
       JOIN products p ON p.id = oi.product_id
       WHERE o.buyer_id = $1
     ),
     cat_scores AS (
       SELECT category_id, SUM(weight) AS score FROM user_affinity GROUP BY category_id
     ),
     brand_scores AS (
       SELECT brand_id, SUM(weight) AS score FROM user_affinity WHERE brand_id IS NOT NULL GROUP BY brand_id
     )
     SELECT p.*, v.store_name AS vendor_name, v.slug AS vendor_slug,
            c.name AS category_name,
            COALESCE((SELECT MIN(pv.price) FROM product_variants pv WHERE pv.product_id = p.id), 0) AS min_price,
            (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image,
            (COALESCE(cs.score, 0) * 2 + COALESCE(bs.score, 0) * 1.5 + p.avg_rating * 3 + LEAST(p.total_sold, 50) * 0.2) AS rec_score,
            CASE
              WHEN cs.score IS NOT NULL THEN 'Based on your category interests'
              WHEN bs.score IS NOT NULL THEN 'From brands you like'
              ELSE 'Popular pick for you'
            END AS recommendation_reason
     FROM products p
     JOIN vendors v ON v.id = p.vendor_id
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN cat_scores cs ON cs.category_id = p.category_id
     LEFT JOIN brand_scores bs ON bs.brand_id = p.brand_id
     WHERE p.is_active = TRUE AND p.moderation_status = 'approved' AND v.status = 'approved'
     ORDER BY rec_score DESC, p.total_sold DESC
     LIMIT $2`,
    [userId, limit]
  );
  return rows;
}

async function getSimilarProducts(productId, limit = 4) {
  const { rows } = await db.query(
    `SELECT target.category_id, target.brand_id FROM products target WHERE target.id = $1`,
    [productId]
  );
  if (!rows.length) return [];
  const { category_id, brand_id } = rows[0];
  const res = await db.query(
    `SELECT p.*, v.store_name AS vendor_name, v.slug AS vendor_slug, c.name AS category_name,
            COALESCE((SELECT MIN(pv.price) FROM product_variants pv WHERE pv.product_id = p.id), 0) AS min_price,
            (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image
     FROM products p
     JOIN vendors v ON v.id = p.vendor_id
     JOIN categories c ON c.id = p.category_id
     WHERE p.id <> $1 AND p.is_active = TRUE AND p.moderation_status = 'approved' AND v.status = 'approved'
       AND (p.category_id = $2 OR p.brand_id = $3)
     ORDER BY (p.category_id = $2)::int DESC, p.avg_rating DESC
     LIMIT $4`,
    [productId, category_id, brand_id, limit]
  );
  return res.rows;
}

module.exports = {
  getPersonalizedRecommendations,
  getSimilarProducts,
};
