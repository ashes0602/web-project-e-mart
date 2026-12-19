const bcrypt = require('bcryptjs');
const { withTransaction, initializeDatabase, closeDataSource } = require('../config/db');

async function seed() {
  console.log('Seeding MarketSphere database...');
  const passwordHash = await bcrypt.hash('Password123!', 10);

  await withTransaction(async (client) => {
    const existing = await client.query(`SELECT COUNT(*)::int AS cnt FROM users`);
    if (existing.rows[0].cnt > 0) {
      console.log('Database already seeded. Skipping duplicate insert.');
      return;
    }

    // 1. Users (Admin, Operations, 2 Approved Vendors, 1 Pending Vendor, 2 Buyers)
    const usersRes = await client.query(
      `INSERT INTO users (full_name, email, password_hash, phone, role)
       VALUES
         ('Ayesha Siddiqui', 'admin@marketsphere.com', $1, '+92-300-1110001', 'admin'),
         ('Bilal Mahmood', 'ops@marketsphere.com', $1, '+92-300-1110002', 'operations'),
         ('Tariq Zaman', 'vendor.technova@marketsphere.com', $1, '+92-301-2220001', 'vendor'),
         ('Sana Tariq', 'vendor.urbanstyle@marketsphere.com', $1, '+92-301-2220002', 'vendor'),
         ('Hamza Raza', 'vendor.homecraft@marketsphere.com', $1, '+92-301-2220003', 'vendor'),
         ('Ali Hassan', 'buyer.ali@marketsphere.com', $1, '+92-321-3330001', 'buyer'),
         ('Zainab Khan', 'buyer.zainab@marketsphere.com', $1, '+92-321-3330002', 'buyer')
       RETURNING id, email, role`,
      [passwordHash]
    );
    const byEmail = Object.fromEntries(usersRes.rows.map((u) => [u.email, u]));

    // 2. Buyer Addresses
    await client.query(
      `INSERT INTO user_addresses (user_id, label, recipient_name, phone, street_line1, city, state, postal_code, is_default)
       VALUES
         ($1, 'Home', 'Ali Hassan', '+92-321-3330001', 'House 42, Block H, Gulberg II', 'Lahore', 'Punjab', '54660', true),
         ($1, 'Office', 'Ali Hassan', '+92-321-3330001', 'Suite 14, Arfa Software Tech Park', 'Lahore', 'Punjab', '54600', false),
         ($2, 'Home', 'Zainab Khan', '+92-321-3330002', 'Plot 18, F-7/2', 'Islamabad', 'ICT', '44000', true)`,
      [byEmail['buyer.ali@marketsphere.com'].id, byEmail['buyer.zainab@marketsphere.com'].id]
    );

    // 3. Vendors
    const vendorsRes = await client.query(
      `INSERT INTO vendors (user_id, store_name, slug, description, logo_url, banner_url, business_reg_no, tax_id, bank_account_title, bank_iban, status, commission_rate, verified_at, approved_by)
       VALUES
         ($1, 'TechNova Electronics', 'technova-electronics',
          'Authorized multi-brand electronics, audio gear, mechanical keyboards, and smart accessories with 1-year warranty.',
          'https://images.unsplash.com/photo-1518770660439-4636190af475?w=300&q=80',
          'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&q=80',
          'REG-TN-2024-089', 'NTN-8812390-1', 'TechNova Pvt Ltd', 'PK36SCBL0000001123456702',
          'approved', 10.00, NOW(), $4),
         ($2, 'UrbanStyle Studio', 'urbanstyle-studio',
          'Contemporary apparel, minimalist streetwear, leather goods, and everyday carry essentials.',
          'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=300&q=80',
          'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=1200&q=80',
          'REG-US-2024-114', 'NTN-9934120-5', 'UrbanStyle SMC', 'PK12MEZN0002110045678901',
          'approved', 12.00, NOW(), $4),
         ($3, 'HomeCraft Living', 'homecraft-living',
          'Handcrafted lighting, ceramic tableware, and ergonomic home office furniture.',
          'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=300&q=80',
          'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200&q=80',
          'REG-HC-2026-205', 'NTN-7755441-2', 'HomeCraft Traders', 'PK88HABB0009911223344556',
          'pending', 10.00, NULL, NULL)
       RETURNING id, slug`,
      [
        byEmail['vendor.technova@marketsphere.com'].id,
        byEmail['vendor.urbanstyle@marketsphere.com'].id,
        byEmail['vendor.homecraft@marketsphere.com'].id,
        byEmail['admin@marketsphere.com'].id,
      ]
    );
    const vendorBySlug = Object.fromEntries(vendorsRes.rows.map((v) => [v.slug, v.id]));

    await client.query(
      `INSERT INTO vendor_approval_history (vendor_id, previous_status, new_status, changed_by, note)
       VALUES
         ($1, 'pending', 'approved', $4, 'Business registration and NTN verified.'),
         ($2, 'pending', 'approved', $4, 'Storefront compliance verified.'),
         ($3, NULL, 'pending', $5, 'Initial vendor application submitted.')`,
      [
        vendorBySlug['technova-electronics'],
        vendorBySlug['urbanstyle-studio'],
        vendorBySlug['homecraft-living'],
        byEmail['admin@marketsphere.com'].id,
        byEmail['vendor.homecraft@marketsphere.com'].id,
      ]
    );

    // 4. Categories, Brands, Tags
    const catsRes = await client.query(
      `INSERT INTO categories (name, slug, description)
       VALUES
         ('Electronics & Audio', 'electronics-audio', 'Headphones, keyboards, wearables, and accessories'),
         ('Fashion & Apparel', 'fashion-apparel', 'Jackets, sneakers, and minimalist clothing'),
         ('Home & Workspace', 'home-workspace', 'Desk lamps, stands, and smart living essentials'),
         ('Accessories & Bags', 'accessories-bags', 'Backpacks, sleeves, and leather goods')
       RETURNING id, slug`
    );
    const catBySlug = Object.fromEntries(catsRes.rows.map((c) => [c.slug, c.id]));

    const brandsRes = await client.query(
      `INSERT INTO brands (name, slug)
       VALUES
         ('SonicCore', 'soniccore'),
         ('KeyPulse', 'keypulse'),
         ('NordicWear', 'nordicwear'),
         ('LumenDesk', 'lumendesk'),
         ('AeroPack', 'aeropack')
       RETURNING id, slug`
    );
    const brandBySlug = Object.fromEntries(brandsRes.rows.map((b) => [b.slug, b.id]));

    const tagsRes = await client.query(
      `INSERT INTO tags (name, slug)
       VALUES
         ('Wireless', 'wireless'),
         ('Bestseller', 'bestseller'),
         ('Ergonomic', 'ergonomic'),
         ('Eco-Friendly', 'eco-friendly'),
         ('Limited Edition', 'limited-edition')
       RETURNING id, slug`
    );
    const tagBySlug = Object.fromEntries(tagsRes.rows.map((t) => [t.slug, t.id]));

    // 5. Products + Images + Variants
    const productsData = [
      {
        vendorId: vendorBySlug['technova-electronics'],
        categoryId: catBySlug['electronics-audio'],
        brandId: brandBySlug['soniccore'],
        title: 'SonicCore ANC Pro Wireless Headphones',
        slug: 'soniccore-anc-pro-wireless-headphones',
        description: 'Active noise cancelling over-ear headphones with 45-hour battery life, multipoint Bluetooth 5.3, and memory foam ear cushions.',
        attributesSummary: { connectivity: 'Bluetooth 5.3', battery: '45h', anc: 'Hybrid -42dB' },
        avgRating: 4.8,
        reviewCount: 2,
        totalSold: 48,
        tags: ['wireless', 'bestseller'],
        images: [
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
          'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800&q=80',
        ],
        variants: [
          { sku: 'SC-ANC-BLK', name: 'Matte Black', attrs: { Color: 'Matte Black' }, price: 149.99, compareAt: 189.99, stock: 24, threshold: 5 },
          { sku: 'SC-ANC-SLV', name: 'Lunar Silver', attrs: { Color: 'Lunar Silver' }, price: 154.99, compareAt: 189.99, stock: 4, threshold: 5 },
        ],
      },
      {
        vendorId: vendorBySlug['technova-electronics'],
        categoryId: catBySlug['electronics-audio'],
        brandId: brandBySlug['keypulse'],
        title: 'KeyPulse 75% Mechanical Keyboard',
        slug: 'keypulse-75-mechanical-keyboard',
        description: 'Hot-swappable gasket-mounted aluminum mechanical keyboard with PBT keycaps, tri-mode wireless, and warm white backlight.',
        attributesSummary: { layout: '75%', switches: 'Hot-swappable', frame: 'CNC Aluminum' },
        avgRating: 4.9,
        reviewCount: 1,
        totalSold: 36,
        tags: ['wireless', 'ergonomic', 'bestseller'],
        images: [
          'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&q=80',
          'https://images.unsplash.com/photo-1595225476474-87563907a212?w=800&q=80',
        ],
        variants: [
          { sku: 'KP-75-RED', name: 'Linear Red Switch / Charcoal', attrs: { Switch: 'Linear Red', Color: 'Charcoal' }, price: 119.00, compareAt: 145.00, stock: 18, threshold: 5 },
          { sku: 'KP-75-BRN', name: 'Tactile Brown Switch / Chalk', attrs: { Switch: 'Tactile Brown', Color: 'Chalk' }, price: 124.00, compareAt: 145.00, stock: 12, threshold: 5 },
        ],
      },
      {
        vendorId: vendorBySlug['technova-electronics'],
        categoryId: catBySlug['home-workspace'],
        brandId: brandBySlug['lumendesk'],
        title: 'LumenDesk LED Monitor Light Bar',
        slug: 'lumendesk-led-monitor-light-bar',
        description: 'Asymmetric optical desk light bar that eliminates screen glare with wireless rotary dimmer puck and auto-dimming sensor.',
        attributesSummary: { cri: 'Ra>95', colorTemp: '2700K-6500K' },
        avgRating: 4.6,
        reviewCount: 0,
        totalSold: 22,
        tags: ['ergonomic'],
        images: [
          'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&q=80',
        ],
        variants: [
          { sku: 'LD-BAR-STD', name: 'Space Gray 50cm', attrs: { Size: '50cm', Color: 'Space Gray' }, price: 59.99, compareAt: 79.99, stock: 30, threshold: 6 },
        ],
      },
      {
        vendorId: vendorBySlug['urbanstyle-studio'],
        categoryId: catBySlug['fashion-apparel'],
        brandId: brandBySlug['nordicwear'],
        title: 'NordicWear All-Weather Tech Trench',
        slug: 'nordicwear-all-weather-tech-trench',
        description: 'Breathable 3-layer waterproof shell jacket with taped seams, magnetic storm flap, and minimalist urban silhouette.',
        attributesSummary: { waterproof: '15,000mm', fit: 'Relaxed Tailored' },
        avgRating: 4.7,
        reviewCount: 1,
        totalSold: 19,
        tags: ['eco-friendly', 'limited-edition'],
        images: [
          'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&q=80',
          'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800&q=80',
        ],
        variants: [
          { sku: 'NW-TRN-OLV-M', name: 'Olive / Size M', attrs: { Color: 'Olive', Size: 'M' }, price: 139.00, compareAt: 175.00, stock: 14, threshold: 4 },
          { sku: 'NW-TRN-OLV-L', name: 'Olive / Size L', attrs: { Color: 'Olive', Size: 'L' }, price: 139.00, compareAt: 175.00, stock: 3, threshold: 4 },
          { sku: 'NW-TRN-BLK-M', name: 'Obsidian / Size M', attrs: { Color: 'Obsidian', Size: 'M' }, price: 145.00, compareAt: 175.00, stock: 10, threshold: 4 },
        ],
      },
      {
        vendorId: vendorBySlug['urbanstyle-studio'],
        categoryId: catBySlug['accessories-bags'],
        brandId: brandBySlug['aeropack'],
        title: 'AeroPack Commuter 22L Laptop Backpack',
        slug: 'aeropack-commuter-22l-laptop-backpack',
        description: 'Weather-resistant ballistic nylon backpack with suspended 16-inch laptop sleeve, luggage pass-through, and quick-access tech pouch.',
        attributesSummary: { capacity: '22L', material: '1680D Ballistic Nylon' },
        avgRating: 4.8,
        reviewCount: 0,
        totalSold: 31,
        tags: ['bestseller', 'eco-friendly'],
        images: [
          'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
          'https://images.unsplash.com/photo-1581605405669-fcdf81165afa?w=800&q=80',
        ],
        variants: [
          { sku: 'AP-22L-SLT', name: 'Slate Navy 22L', attrs: { Color: 'Slate Navy' }, price: 89.50, compareAt: 110.00, stock: 25, threshold: 5 },
          { sku: 'AP-22L-BLK', name: 'Jet Black 22L', attrs: { Color: 'Jet Black' }, price: 89.50, compareAt: 110.00, stock: 19, threshold: 5 },
        ],
      },
      {
        vendorId: vendorBySlug['urbanstyle-studio'],
        categoryId: catBySlug['fashion-apparel'],
        brandId: brandBySlug['nordicwear'],
        title: 'NordicWear Merino Everyday Sneakers',
        slug: 'nordicwear-merino-everyday-sneakers',
        description: 'Ultra-lightweight merino wool knit sneakers with cushioned EVA sole and removable ergonomic insole.',
        attributesSummary: { upper: 'ZQ Merino Wool', weight: '240g' },
        avgRating: 4.5,
        reviewCount: 0,
        totalSold: 15,
        tags: ['eco-friendly', 'ergonomic'],
        images: [
          'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
        ],
        variants: [
          { sku: 'NW-SNK-42', name: 'Cloud White / EU 42', attrs: { Color: 'Cloud White', Size: 'EU 42' }, price: 98.00, compareAt: 120.00, stock: 16, threshold: 4 },
          { sku: 'NW-SNK-43', name: 'Cloud White / EU 43', attrs: { Color: 'Cloud White', Size: 'EU 43' }, price: 98.00, compareAt: 120.00, stock: 11, threshold: 4 },
        ],
      },
    ];

    const variantIdsBySku = {};
    const productIdsBySlug = {};

    for (const p of productsData) {
      const prodRes = await client.query(
        `INSERT INTO products (vendor_id, category_id, brand_id, title, slug, description, attributes_summary, moderation_status, avg_rating, review_count, total_sold)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'approved', $8, $9, $10)
         RETURNING id`,
        [
          p.vendorId,
          p.categoryId,
          p.brandId,
          p.title,
          p.slug,
          p.description,
          JSON.stringify(p.attributesSummary),
          p.avgRating,
          p.reviewCount,
          p.totalSold,
        ]
      );
      const productId = prodRes.rows[0].id;
      productIdsBySlug[p.slug] = productId;

      for (const tSlug of p.tags) {
        await client.query(
          `INSERT INTO product_tags (product_id, tag_id) VALUES ($1, $2)`,
          [productId, tagBySlug[tSlug]]
        );
      }

      for (let i = 0; i < p.images.length; i++) {
        await client.query(
          `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
           VALUES ($1, $2, $3, $4, $5)`,
          [productId, p.images[i], p.title, i === 0, i]
        );
      }

      for (const v of p.variants) {
        const vRes = await client.query(
          `INSERT INTO product_variants (product_id, sku, variant_name, attributes, price, compare_at_price, stock_quantity, low_stock_threshold)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING id`,
          [productId, v.sku, v.name, JSON.stringify(v.attrs), v.price, v.compareAt, v.stock, v.threshold]
        );
        variantIdsBySku[v.sku] = vRes.rows[0].id;
      }
    }

    // 6. Scheduled Flash Sale (Active for next 48 hours)
    const fsRes = await client.query(
      `INSERT INTO flash_sales (title, description, starts_at, ends_at, is_active, created_by)
       VALUES (
         'Weekend Tech & Style Flash Drop',
         'Limited allocated inventory at exclusive flash pricing before the timer expires.',
         NOW() - INTERVAL '2 hours',
         NOW() + INTERVAL '48 hours',
         TRUE,
         $1
       ) RETURNING id`,
      [byEmail['admin@marketsphere.com'].id]
    );
    await client.query(
      `INSERT INTO flash_sale_items (flash_sale_id, variant_id, flash_price, allocated_stock, sold_count)
       VALUES
         ($1, $2, 119.99, 10, 3),
         ($1, $3, 69.50, 8, 2)`,
      [fsRes.rows[0].id, variantIdsBySku['SC-ANC-BLK'], variantIdsBySku['AP-22L-SLT']]
    );

    // 7. Coupons
    await client.query(
      `INSERT INTO coupons (code, vendor_id, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, used_count, expires_at)
       VALUES
         ('WELCOME10', NULL, 'percentage', 10.00, 50.00, 35.00, 500, 12, NOW() + INTERVAL '90 days'),
         ('SAVE20', NULL, 'fixed', 20.00, 120.00, NULL, 200, 4, NOW() + INTERVAL '60 days'),
         ('TECH15', $1, 'percentage', 15.00, 80.00, 40.00, 100, 2, NOW() + INTERVAL '30 days')`,
      [vendorBySlug['technova-electronics']]
    );

    // 8. Sample Split Orders (One Delivered multi-vendor order, one Shipped order)
    const buyerAli = byEmail['buyer.ali@marketsphere.com'].id;
    const addrJson = JSON.stringify({
      recipient_name: 'Ali Hassan',
      phone: '+92-321-3330001',
      street_line1: 'House 42, Block H, Gulberg II',
      city: 'Lahore',
      state: 'Punjab',
      postal_code: '54660',
      country: 'Pakistan',
    });

    const ord1 = await client.query(
      `INSERT INTO orders (order_number, buyer_id, shipping_address, delivery_option, shipping_fee, coupon_code, discount_amount, subtotal_amount, tax_amount, total_amount, payment_method, payment_status, payment_reference)
       VALUES ('MS-2026-1001', $1, $2, 'express', 12.00, 'WELCOME10', 23.95, 239.49, 0, 227.54, 'card', 'paid', 'TXN-VISA-904821')
       RETURNING id`,
      [buyerAli, addrJson]
    );

    const vo1 = await client.query(
      `INSERT INTO vendor_orders (sub_order_number, order_id, vendor_id, status, subtotal_amount, shipping_share, discount_share, commission_rate, commission_amount, net_vendor_earnings)
       VALUES ('MS-2026-1001-V1', $1, $2, 'delivered', 149.99, 6.00, 15.00, 10.00, 15.00, 134.99)
       RETURNING id`,
      [ord1.rows[0].id, vendorBySlug['technova-electronics']]
    );
    const vo2 = await client.query(
      `INSERT INTO vendor_orders (sub_order_number, order_id, vendor_id, status, subtotal_amount, shipping_share, discount_share, commission_rate, commission_amount, net_vendor_earnings)
       VALUES ('MS-2026-1001-V2', $1, $2, 'delivered', 89.50, 6.00, 8.95, 12.00, 10.74, 78.76)
       RETURNING id`,
      [ord1.rows[0].id, vendorBySlug['urbanstyle-studio']]
    );

    await client.query(
      `INSERT INTO order_items (vendor_order_id, product_id, variant_id, product_title, variant_name, sku, unit_price, quantity, line_total)
       VALUES
         ($1, $3, $4, 'SonicCore ANC Pro Wireless Headphones', 'Matte Black', 'SC-ANC-BLK', 149.99, 1, 149.99),
         ($2, $5, $6, 'AeroPack Commuter 22L Laptop Backpack', 'Slate Navy 22L', 'AP-22L-SLT', 89.50, 1, 89.50)`,
      [
        vo1.rows[0].id,
        vo2.rows[0].id,
        productIdsBySlug['soniccore-anc-pro-wireless-headphones'],
        variantIdsBySku['SC-ANC-BLK'],
        productIdsBySlug['aeropack-commuter-22l-laptop-backpack'],
        variantIdsBySku['AP-22L-SLT'],
      ]
    );

    await client.query(
      `INSERT INTO shipments (vendor_order_id, carrier, tracking_number, tracking_url, status, shipped_at, delivered_at, updated_by)
       VALUES
         ($1, 'TCS Express', 'TCS-99812004', 'https://track.tcsexpress.com/TCS-99812004', 'delivered', NOW() - INTERVAL '4 days', NOW() - INTERVAL '1 day', $3),
         ($2, 'Leopards Courier', 'LEO-55412980', 'https://track.leopardscourier.com/LEO-55412980', 'delivered', NOW() - INTERVAL '4 days', NOW() - INTERVAL '1 day', $4)`,
      [
        vo1.rows[0].id,
        vo2.rows[0].id,
        byEmail['vendor.technova@marketsphere.com'].id,
        byEmail['vendor.urbanstyle@marketsphere.com'].id,
      ]
    );

    await client.query(
      `INSERT INTO order_status_history (vendor_order_id, previous_status, new_status, changed_by, actor_role, note)
       VALUES
         ($1, NULL, 'placed', $3, 'buyer', 'Order placed and payment confirmed.'),
         ($1, 'placed', 'confirmed', $4, 'vendor', 'Confirmed inventory and queued for packing.'),
         ($1, 'confirmed', 'shipped', $4, 'vendor', 'Dispatched via TCS Express.'),
         ($1, 'shipped', 'delivered', $5, 'operations', 'Delivered to recipient.'),
         ($2, NULL, 'placed', $3, 'buyer', 'Order placed and payment confirmed.'),
         ($2, 'placed', 'delivered', $5, 'operations', 'Delivered to recipient.')`,
      [
        vo1.rows[0].id,
        vo2.rows[0].id,
        buyerAli,
        byEmail['vendor.technova@marketsphere.com'].id,
        byEmail['ops@marketsphere.com'].id,
      ]
    );

    // Second active order (placed -> confirmed) so buyer can test cancellation or chat
    const ord2 = await client.query(
      `INSERT INTO orders (order_number, buyer_id, shipping_address, delivery_option, shipping_fee, discount_amount, subtotal_amount, tax_amount, total_amount, payment_method, payment_status, payment_reference)
       VALUES ('MS-2026-1002', $1, $2, 'standard', 5.00, 0, 119.00, 0, 124.00, 'wallet', 'paid', 'TXN-WAL-441092')
       RETURNING id`,
      [buyerAli, addrJson]
    );
    const vo3 = await client.query(
      `INSERT INTO vendor_orders (sub_order_number, order_id, vendor_id, status, subtotal_amount, shipping_share, discount_share, commission_rate, commission_amount, net_vendor_earnings)
       VALUES ('MS-2026-1002-V1', $1, $2, 'confirmed', 119.00, 5.00, 0, 10.00, 11.90, 107.10)
       RETURNING id`,
      [ord2.rows[0].id, vendorBySlug['technova-electronics']]
    );
    await client.query(
      `INSERT INTO order_items (vendor_order_id, product_id, variant_id, product_title, variant_name, sku, unit_price, quantity, line_total)
       VALUES ($1, $2, $3, 'KeyPulse 75% Mechanical Keyboard', 'Linear Red Switch / Charcoal', 'KP-75-RED', 119.00, 1, 119.00)`,
      [vo3.rows[0].id, productIdsBySlug['keypulse-75-mechanical-keyboard'], variantIdsBySku['KP-75-RED']]
    );
    await client.query(
      `INSERT INTO order_status_history (vendor_order_id, previous_status, new_status, changed_by, actor_role, note)
       VALUES
         ($1, NULL, 'placed', $2, 'buyer', 'Order placed via wallet.'),
         ($1, 'placed', 'confirmed', $3, 'vendor', 'Order confirmed by TechNova Electronics.')`,
      [vo3.rows[0].id, buyerAli, byEmail['vendor.technova@marketsphere.com'].id]
    );

    // 9. Payout Ledger entries
    await client.query(
      `INSERT INTO payout_ledger (vendor_id, vendor_order_id, entry_type, amount, balance_after, description, status)
       VALUES
         ($1, $3, 'credit_sale', 134.99, 134.99, 'Net earnings for sub-order MS-2026-1001-V1 (10% commission deducted)', 'posted'),
         ($2, $4, 'credit_sale', 78.76, 78.76, 'Net earnings for sub-order MS-2026-1001-V2 (12% commission deducted)', 'posted')`,
      [vendorBySlug['technova-electronics'], vendorBySlug['urbanstyle-studio'], vo1.rows[0].id, vo2.rows[0].id]
    );

    // 10. Verified-Purchase Reviews
    await client.query(
      `INSERT INTO reviews (product_id, buyer_id, vendor_order_id, rating, title, comment, is_verified_purchase)
       VALUES
         ($1, $3, $4, 5, 'Crisp sound and unbeatable ANC', 'Used these on a 6-hour flight and daily coding sessions. Zero ear fatigue.', TRUE),
         ($2, $3, $5, 5, 'Perfect 22L daily carry', 'Fits my 16-inch MacBook Pro cleanly and survived heavy rain without a drop inside.', TRUE)`,
      [
        productIdsBySlug['soniccore-anc-pro-wireless-headphones'],
        productIdsBySlug['aeropack-commuter-22l-laptop-backpack'],
        buyerAli,
        vo1.rows[0].id,
        vo2.rows[0].id,
      ]
    );

    // 11. Sample Chat Messages on active sub-order
    await client.query(
      `INSERT INTO chat_messages (vendor_order_id, sender_id, sender_role, message)
       VALUES
         ($1, $2, 'buyer', 'Hi! Could you include extra foam protection in the keyboard box?'),
         ($1, $3, 'vendor', 'Absolutely Ali! We double-box all KeyPulse mechanical keyboards before dispatch.')`,
      [vo3.rows[0].id, buyerAli, byEmail['vendor.technova@marketsphere.com'].id]
    );

    // 12. Notifications & Audit Trail
    await client.query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES
         ($1, 'low_stock', 'Low Stock Alert: SonicCore ANC Pro', 'Lunar Silver (SC-ANC-SLV) has 4 units remaining (threshold: 5).', '/vendor/dashboard'),
         ($2, 'vendor_pending', 'Vendor Approval Required', 'HomeCraft Living submitted verification documents for review.', '/admin/dashboard'),
         ($3, 'order_confirmed', 'Order MS-2026-1002-V1 Confirmed', 'TechNova Electronics confirmed your mechanical keyboard order.', '/orders')`,
      [
        byEmail['vendor.technova@marketsphere.com'].id,
        byEmail['admin@marketsphere.com'].id,
        buyerAli,
      ]
    );

    await client.query(
      `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, new_values)
       VALUES
         ($1, 'admin', 'VENDOR_APPROVED', 'vendor', $2, '{"status":"approved"}'::jsonb),
         ($1, 'admin', 'FLASH_SALE_CREATED', 'flash_sale', '1', '{"title":"Weekend Tech & Style Flash Drop"}'::jsonb)`,
      [byEmail['admin@marketsphere.com'].id, String(vendorBySlug['technova-electronics'])]
    );
  });

  console.log('Seed completed successfully.');
}

if (require.main === module) {
  initializeDatabase()
    .then(seed)
    .catch((error) => {
      console.error('Seed failed:', error);
      process.exitCode = 1;
    })
    .finally(closeDataSource);
}

module.exports = { seed };
