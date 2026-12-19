const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { logAudit } = require('./auditService');

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function getTaxonomies() {
  const [cats, brands, tags] = await Promise.all([
    db.query(`SELECT * FROM categories ORDER BY name ASC`),
    db.query(`SELECT * FROM brands ORDER BY name ASC`),
    db.query(`SELECT * FROM tags ORDER BY name ASC`),
  ]);
  return {
    categories: cats.rows,
    brands: brands.rows,
    tags: tags.rows,
  };
}

async function listProducts(filters = {}) {
  const {
    q,
    category,
    brand,
    vendorId,
    tag,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    flashSaleOnly,
    moderationStatus = 'approved',
    includeAllStatuses = false,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = filters;

  const params = [];
  const where = [];

  if (!includeAllStatuses) {
    where.push(`p.is_active = TRUE`);
    params.push(moderationStatus);
    where.push(`p.moderation_status = $${params.length}`);
    where.push(`v.status = 'approved'`);
  } else if (moderationStatus && moderationStatus !== 'all') {
    params.push(moderationStatus);
    where.push(`p.moderation_status = $${params.length}`);
  }

  if (q) {
    params.push(`%${q}%`);
    where.push(
      `(p.title ILIKE $${params.length} OR p.description ILIKE $${params.length} OR EXISTS (SELECT 1 FROM product_variants pv2 WHERE pv2.product_id = p.id AND pv2.sku ILIKE $${params.length}))`
    );
  }
  if (category) {
    params.push(category);
    where.push(`(c.slug = $${params.length} OR c.id::text = $${params.length})`);
  }
  if (brand) {
    params.push(brand);
    where.push(`(b.slug = $${params.length} OR b.id::text = $${params.length})`);
  }
  if (vendorId) {
    params.push(vendorId);
    where.push(`(v.id::text = $${params.length} OR v.slug = $${params.length})`);
  }
  if (tag) {
    params.push(tag);
    where.push(
      `EXISTS (SELECT 1 FROM product_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.product_id = p.id AND t.slug = $${params.length})`
    );
  }
  if (minPrice !== undefined && minPrice !== '') {
    params.push(Number(minPrice));
    where.push(`EXISTS (SELECT 1 FROM product_variants pv3 WHERE pv3.product_id = p.id AND pv3.price >= $${params.length})`);
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    params.push(Number(maxPrice));
    where.push(`EXISTS (SELECT 1 FROM product_variants pv4 WHERE pv4.product_id = p.id AND pv4.price <= $${params.length})`);
  }
  if (minRating !== undefined && minRating !== '') {
    params.push(Number(minRating));
    where.push(`p.avg_rating >= $${params.length}`);
  }
  if (inStock === 'true' || inStock === true) {
    where.push(
      `EXISTS (SELECT 1 FROM product_variants pv5 WHERE pv5.product_id = p.id AND pv5.is_active = TRUE AND (pv5.stock_quantity - pv5.reserved_quantity) > 0)`
    );
  }
  if (flashSaleOnly === 'true' || flashSaleOnly === true) {
    where.push(
      `EXISTS (
        SELECT 1 FROM flash_sale_items fsi
        JOIN flash_sales fs ON fs.id = fsi.flash_sale_id
        JOIN product_variants pvf ON pvf.id = fsi.variant_id
        WHERE pvf.product_id = p.id AND fs.is_active = TRUE AND NOW() BETWEEN fs.starts_at AND fs.ends_at AND fsi.sold_count < fsi.allocated_stock
      )`
    );
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const sortMap = {
    newest: 'p.created_at DESC',
    price_asc: 'min_price ASC',
    price_desc: 'min_price DESC',
    rating: 'p.avg_rating DESC, p.review_count DESC',
    bestselling: 'p.total_sold DESC',
  };
  const orderBy = sortMap[sort] || sortMap.newest;

  const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 60);
  const safePage = Math.max(Number(page) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM products p
     JOIN vendors v ON v.id = p.vendor_id
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN brands b ON b.id = p.brand_id
     ${whereSql}`,
    params
  );
  const total = countRes.rows[0].total;

  params.push(safeLimit, offset);
  const { rows } = await db.query(
    `SELECT p.*,
            v.store_name AS vendor_name, v.slug AS vendor_slug, v.status AS vendor_status,
            c.name AS category_name, c.slug AS category_slug,
            b.name AS brand_name, b.slug AS brand_slug,
            COALESCE((SELECT MIN(pv.price) FROM product_variants pv WHERE pv.product_id = p.id AND pv.is_active = TRUE), 0) AS min_price,
            COALESCE((SELECT MAX(pv.price) FROM product_variants pv WHERE pv.product_id = p.id AND pv.is_active = TRUE), 0) AS max_price,
            COALESCE((SELECT SUM(pv.stock_quantity - pv.reserved_quantity) FROM product_variants pv WHERE pv.product_id = p.id AND pv.is_active = TRUE), 0)::int AS available_stock,
            (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image,
            (SELECT json_agg(json_build_object('id', t.id, 'name', t.name, 'slug', t.slug))
             FROM product_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.product_id = p.id) AS tags,
            (SELECT json_agg(json_build_object(
               'id', pv.id,
               'sku', pv.sku,
               'variant_name', pv.variant_name,
               'attributes', pv.attributes,
               'price', pv.price,
               'stock_quantity', pv.stock_quantity,
               'reserved_quantity', pv.reserved_quantity,
               'low_stock_threshold', pv.low_stock_threshold,
               'is_active', pv.is_active
             ) ORDER BY pv.price ASC)
             FROM product_variants pv WHERE pv.product_id = p.id) AS variants,
            (SELECT json_build_object(
               'flash_sale_item_id', fsi.id,
               'flash_price', fsi.flash_price,
               'ends_at', fs.ends_at,
               'remaining', fsi.allocated_stock - fsi.sold_count
             )
             FROM flash_sale_items fsi
             JOIN flash_sales fs ON fs.id = fsi.flash_sale_id
             JOIN product_variants pvf ON pvf.id = fsi.variant_id
             WHERE pvf.product_id = p.id AND fs.is_active = TRUE AND NOW() BETWEEN fs.starts_at AND fs.ends_at AND fsi.sold_count < fsi.allocated_stock
             ORDER BY fsi.flash_price ASC LIMIT 1) AS active_flash_sale
     FROM products p
     JOIN vendors v ON v.id = p.vendor_id
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN brands b ON b.id = p.brand_id
     ${whereSql}
     ORDER BY ${orderBy}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return {
    items: rows,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    },
  };
}

async function getProductDetail(idOrSlug, userId = null) {
  const isNumeric = /^\d+$/.test(String(idOrSlug));
  const { rows } = await db.query(
    `SELECT p.*,
            v.id AS vendor_id, v.store_name AS vendor_name, v.slug AS vendor_slug, v.status AS vendor_status, v.logo_url AS vendor_logo,
            c.name AS category_name, c.slug AS category_slug,
            b.name AS brand_name, b.slug AS brand_slug
     FROM products p
     JOIN vendors v ON v.id = p.vendor_id
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN brands b ON b.id = p.brand_id
     WHERE ${isNumeric ? 'p.id = $1' : 'p.slug = $1'}`,
    [idOrSlug]
  );
  if (!rows.length) throw new AppError('Product not found.', 404);
  const product = rows[0];

  const [imagesRes, variantsRes, tagsRes] = await Promise.all([
    db.query(
      `SELECT * FROM product_images WHERE product_id = $1 ORDER BY is_primary DESC, sort_order ASC`,
      [product.id]
    ),
    db.query(
      `SELECT pv.*,
              (pv.stock_quantity - pv.reserved_quantity)::int AS available_stock,
              (SELECT json_build_object(
                 'flash_sale_item_id', fsi.id,
                 'flash_sale_id', fs.id,
                 'title', fs.title,
                 'flash_price', fsi.flash_price,
                 'allocated_stock', fsi.allocated_stock,
                 'sold_count', fsi.sold_count,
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
       FROM product_variants pv
       WHERE pv.product_id = $1
       ORDER BY pv.price ASC`,
      [product.id]
    ),
    db.query(
      `SELECT t.* FROM tags t JOIN product_tags pt ON pt.tag_id = t.id WHERE pt.product_id = $1`,
      [product.id]
    ),
  ]);

  if (userId) {
    db.query(`INSERT INTO product_views (user_id, product_id) VALUES ($1, $2)`, [userId, product.id]).catch(
      () => {}
    );
  }

  return {
    ...product,
    images: imagesRes.rows,
    variants: variantsRes.rows,
    tags: tagsRes.rows,
  };
}

async function createProduct(vendorId, actorId, payload, uploadedFiles = []) {
  return db.withTransaction(async (client) => {
    const vRes = await client.query(`SELECT status FROM vendors WHERE id = $1`, [vendorId]);
    if (!vRes.rows.length || vRes.rows[0].status !== 'approved') {
      throw new AppError('Only approved vendors can publish products.', 403);
    }

    const slug = `${slugify(payload.title)}-${Date.now().toString().slice(-5)}`;
    const prodRes = await client.query(
      `INSERT INTO products (vendor_id, category_id, brand_id, title, slug, description, attributes_summary, moderation_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'approved')
       RETURNING *`,
      [
        vendorId,
        Number(payload.category_id),
        payload.brand_id ? Number(payload.brand_id) : null,
        payload.title,
        slug,
        payload.description,
        JSON.stringify(payload.attributes_summary || {}),
      ]
    );
    const product = prodRes.rows[0];

    // Tags
    const tagIds = Array.isArray(payload.tag_ids) ? payload.tag_ids : [];
    for (const tagId of tagIds) {
      await client.query(
        `INSERT INTO product_tags (product_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [product.id, Number(tagId)]
      );
    }

    // Images (uploaded files + optional URLs)
    const imageUrls = [
      ...uploadedFiles.map((f) => `/uploads/products/${f.filename}`),
      ...(Array.isArray(payload.image_urls) ? payload.image_urls.filter(Boolean) : []),
    ];
    if (!imageUrls.length) {
      imageUrls.push('https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80');
    }
    for (let i = 0; i < imageUrls.length; i++) {
      await client.query(
        `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
         VALUES ($1, $2, $3, $4, $5)`,
        [product.id, imageUrls[i], product.title, i === 0, i]
      );
    }

    // Variants (at least 1)
    const variants =
      Array.isArray(payload.variants) && payload.variants.length
        ? payload.variants
        : [
            {
              sku: `SKU-${product.id}-STD`,
              variant_name: 'Standard',
              attributes: {},
              price: Number(payload.price || 49.99),
              compare_at_price: payload.compare_at_price ? Number(payload.compare_at_price) : null,
              stock_quantity: Number(payload.stock_quantity || 10),
              low_stock_threshold: Number(payload.low_stock_threshold || 5),
            },
          ];

    for (const v of variants) {
      await client.query(
        `INSERT INTO product_variants (product_id, sku, variant_name, attributes, price, compare_at_price, stock_quantity, low_stock_threshold)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          product.id,
          v.sku,
          v.variant_name || 'Standard',
          JSON.stringify(v.attributes || {}),
          Number(v.price),
          v.compare_at_price ? Number(v.compare_at_price) : null,
          Number(v.stock_quantity ?? 0),
          Number(v.low_stock_threshold ?? 5),
        ]
      );
    }

    await logAudit(
      {
        actorId,
        actorRole: 'vendor',
        action: 'PRODUCT_CREATED',
        entityType: 'product',
        entityId: product.id,
        newValues: { title: product.title, variantsCount: variants.length },
      },
      client
    );

    return product;
  });
}

async function addProductImages(productId, vendorId, files) {
  const { rows } = await db.query(`SELECT id FROM products WHERE id = $1 AND vendor_id = $2`, [
    productId,
    vendorId,
  ]);
  if (!rows.length) throw new AppError('Product not found or unauthorized.', 404);
  const created = [];
  for (const file of files) {
    const url = `/uploads/products/${file.filename}`;
    const res = await db.query(
      `INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
       VALUES ($1, $2, FALSE, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM product_images WHERE product_id = $1))
       RETURNING *`,
      [productId, url]
    );
    created.push(res.rows[0]);
  }
  return created;
}

async function updateVariantStockAndPrice(variantId, vendorId, { price, stock_quantity, low_stock_threshold }) {
  const { rows } = await db.query(
    `UPDATE product_variants pv
     SET price = COALESCE($1, pv.price),
         stock_quantity = COALESCE($2, pv.stock_quantity),
         low_stock_threshold = COALESCE($3, pv.low_stock_threshold),
         updated_at = NOW()
     FROM products p
     WHERE pv.id = $4 AND pv.product_id = p.id AND p.vendor_id = $5
     RETURNING pv.*`,
    [
      price !== undefined ? Number(price) : null,
      stock_quantity !== undefined ? Number(stock_quantity) : null,
      low_stock_threshold !== undefined ? Number(low_stock_threshold) : null,
      variantId,
      vendorId,
    ]
  );
  if (!rows.length) throw new AppError('Variant not found or unauthorized.', 404);
  return rows[0];
}

async function updateProduct(productId, vendorId, payload) {
  return db.withTransaction(async (client) => {
    const existing = await client.query(
      `SELECT * FROM products WHERE id = $1 AND vendor_id = $2`,
      [productId, vendorId]
    );
    if (!existing.rows.length) throw new AppError('Product not found or unauthorized.', 404);

    const { rows } = await client.query(
      `UPDATE products
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           category_id = COALESCE($3, category_id),
           brand_id = COALESCE($4, brand_id),
           is_active = COALESCE($5, is_active),
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [
        payload.title || null,
        payload.description || null,
        payload.category_id ? Number(payload.category_id) : null,
        payload.brand_id ? Number(payload.brand_id) : null,
        payload.is_active !== undefined ? Boolean(payload.is_active) : null,
        productId,
      ]
    );

    if (Array.isArray(payload.tag_ids)) {
      await client.query(`DELETE FROM product_tags WHERE product_id = $1`, [productId]);
      for (const tagId of payload.tag_ids) {
        await client.query(
          `INSERT INTO product_tags (product_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [productId, Number(tagId)]
        );
      }
    }

    await logAudit(
      {
        actorId: payload.actorId || null,
        actorRole: 'vendor',
        action: 'PRODUCT_UPDATED',
        entityType: 'product',
        entityId: productId,
        newValues: { title: rows[0].title, is_active: rows[0].is_active },
      },
      client
    );
    return rows[0];
  });
}

async function addProductVariant(productId, vendorId, variant) {
  const prod = await db.query(`SELECT id FROM products WHERE id = $1 AND vendor_id = $2`, [
    productId,
    vendorId,
  ]);
  if (!prod.rows.length) throw new AppError('Product not found or unauthorized.', 404);

  const { rows } = await db.query(
    `INSERT INTO product_variants (product_id, sku, variant_name, attributes, price, compare_at_price, stock_quantity, low_stock_threshold)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      productId,
      variant.sku,
      variant.variant_name,
      JSON.stringify(variant.attributes || {}),
      Number(variant.price),
      variant.compare_at_price ? Number(variant.compare_at_price) : null,
      Number(variant.stock_quantity ?? 0),
      Number(variant.low_stock_threshold ?? 5),
    ]
  );
  return rows[0];
}

async function listVariantsForActor(actor) {
  const params = [];
  let whereSql = '';
  if (actor.role === 'vendor') {
    params.push(actor.vendor_id);
    whereSql = 'WHERE p.vendor_id = $1';
  }
  const { rows } = await db.query(
    `SELECT pv.id, pv.sku, pv.variant_name, pv.price, (pv.stock_quantity - pv.reserved_quantity)::int AS available_stock,
            p.id AS product_id, p.title AS product_title, v.store_name
     FROM product_variants pv
     JOIN products p ON p.id = pv.product_id
     JOIN vendors v ON v.id = p.vendor_id
     ${whereSql}
     ORDER BY p.title ASC, pv.price ASC`,
    params
  );
  return rows;
}

async function moderateProduct({ productId, moderationStatus, note, actorId, actorRole }) {
  if (!['approved', 'rejected', 'flagged', 'pending'].includes(moderationStatus)) {
    throw new AppError('Invalid moderation status.', 400);
  }
  const { rows } = await db.query(
    `UPDATE products
     SET moderation_status = $1, moderation_note = $2, updated_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [moderationStatus, note || null, productId]
  );
  if (!rows.length) throw new AppError('Product not found.', 404);
  await logAudit({
    actorId,
    actorRole,
    action: `PRODUCT_${moderationStatus.toUpperCase()}`,
    entityType: 'product',
    entityId: productId,
    newValues: { moderationStatus, note },
  });
  return rows[0];
}

module.exports = {
  getTaxonomies,
  listProducts,
  getProductDetail,
  createProduct,
  updateProduct,
  addProductVariant,
  listVariantsForActor,
  addProductImages,
  updateVariantStockAndPrice,
  moderateProduct,
};
