const db = require('../config/db');
const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');
const { logAudit } = require('./auditService');
const { createNotification, notifyLowStockIfNeeded } = require('./notificationService');

const DELIVERY_FEES = {
  standard: 5.0,
  express: 12.0,
  same_day: 20.0,
};

function calculateShippingFee(deliveryOption, subtotal = 0) {
  if (deliveryOption === 'standard' && subtotal >= 250) return 0;
  return DELIVERY_FEES[deliveryOption] ?? DELIVERY_FEES.standard;
}

function calculateCouponDiscount(coupon, eligibleSubtotal) {
  if (!coupon) return 0;
  if (eligibleSubtotal < Number(coupon.min_order_amount || 0)) {
    return 0;
  }
  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = (eligibleSubtotal * Number(coupon.discount_value)) / 100;
    if (coupon.max_discount_amount !== null && coupon.max_discount_amount !== undefined) {
      discount = Math.min(discount, Number(coupon.max_discount_amount));
    }
  } else {
    discount = Number(coupon.discount_value);
  }
  return Number(Math.min(discount, eligibleSubtotal).toFixed(2));
}

function calculateCommission(amount, commissionRate) {
  const rate = Number(commissionRate ?? env.defaultCommissionRate);
  const commission = Number(((Number(amount) * rate) / 100).toFixed(2));
  const net = Number((Number(amount) - commission).toFixed(2));
  return { rate, commission, net };
}

function canBuyerCancelStatus(status) {
  return ['placed', 'confirmed'].includes(status);
}

async function releaseExpiredReservations(client) {
  const expired = await client.query(
    `UPDATE stock_reservations
     SET status = 'expired'
     WHERE status = 'active' AND expires_at <= NOW()
     RETURNING variant_id, quantity`
  );
  for (const row of expired.rows) {
    await client.query(
      `UPDATE product_variants
       SET reserved_quantity = GREATEST(reserved_quantity - $1, 0)
       WHERE id = $2`,
      [row.quantity, row.variant_id]
    );
  }
}

async function releaseUserActiveReservations(userId, client) {
  const active = await client.query(
    `UPDATE stock_reservations
     SET status = 'released'
     WHERE user_id = $1 AND status = 'active'
     RETURNING variant_id, quantity`,
    [userId]
  );
  for (const row of active.rows) {
    await client.query(
      `UPDATE product_variants
       SET reserved_quantity = GREATEST(reserved_quantity - $1, 0)
       WHERE id = $2`,
      [row.quantity, row.variant_id]
    );
  }
}

async function reserveCheckoutStock(userId) {
  return db.withTransaction(async (client) => {
    await releaseExpiredReservations(client);
    await releaseUserActiveReservations(userId, client);

    const cartRes = await client.query(
      `SELECT ci.variant_id, ci.quantity
       FROM carts c
       JOIN cart_items ci ON ci.cart_id = c.id
       WHERE c.user_id = $1`,
      [userId]
    );
    if (!cartRes.rows.length) {
      throw new AppError('Your shopping cart is empty.', 400);
    }

    const expiresAt = new Date(Date.now() + env.reservationTtlMinutes * 60 * 1000);
    const reservations = [];

    for (const item of cartRes.rows) {
      const vRes = await client.query(
        `SELECT pv.id, pv.sku, pv.variant_name, pv.stock_quantity, pv.reserved_quantity, p.title
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         WHERE pv.id = $1
         FOR UPDATE OF pv`,
        [item.variant_id]
      );
      if (!vRes.rows.length) throw new AppError('Product variant no longer exists.', 404);
      const variant = vRes.rows[0];
      const available = variant.stock_quantity - variant.reserved_quantity;
      if (available < item.quantity) {
        throw new AppError(
          `Insufficient stock for ${variant.title} (${variant.variant_name}). Available: ${available}.`,
          400
        );
      }

      const fsRes = await client.query(
        `SELECT fsi.id, fsi.allocated_stock, fsi.sold_count
         FROM flash_sale_items fsi
         JOIN flash_sales fs ON fs.id = fsi.flash_sale_id
         WHERE fsi.variant_id = $1 AND fs.is_active = TRUE AND NOW() BETWEEN fs.starts_at AND fs.ends_at
         FOR UPDATE OF fsi`,
        [item.variant_id]
      );
      let flashSaleItemId = null;
      if (fsRes.rows.length) {
        const fsItem = fsRes.rows[0];
        if (fsItem.sold_count + item.quantity <= fsItem.allocated_stock) {
          flashSaleItemId = fsItem.id;
        }
      }

      await client.query(
        `UPDATE product_variants SET reserved_quantity = reserved_quantity + $1 WHERE id = $2`,
        [item.quantity, item.variant_id]
      );

      const ins = await client.query(
        `INSERT INTO stock_reservations (user_id, variant_id, flash_sale_item_id, quantity, status, expires_at)
         VALUES ($1, $2, $3, $4, 'active', $5)
         RETURNING *`,
        [userId, item.variant_id, flashSaleItemId, item.quantity, expiresAt]
      );
      reservations.push(ins.rows[0]);
    }

    return {
      expires_at: expiresAt,
      ttl_minutes: env.reservationTtlMinutes,
      reservations,
    };
  });
}

async function previewCoupon(code, subtotal, vendorSubtotals = {}) {
  const { rows } = await db.query(
    `SELECT * FROM coupons
     WHERE UPPER(code) = UPPER($1) AND is_active = TRUE AND NOW() BETWEEN starts_at AND expires_at`,
    [code]
  );
  if (!rows.length) throw new AppError('Invalid or expired promo code.', 400);
  const coupon = rows[0];
  if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
    throw new AppError('Coupon usage limit has been reached.', 400);
  }
  const eligibleSubtotal = coupon.vendor_id
    ? Number(vendorSubtotals[coupon.vendor_id] || 0)
    : Number(subtotal);
  if (eligibleSubtotal <= 0) {
    throw new AppError('This coupon does not apply to the vendors in your cart.', 400);
  }
  if (eligibleSubtotal < Number(coupon.min_order_amount)) {
    throw new AppError(
      `Minimum order amount of $${Number(coupon.min_order_amount).toFixed(2)} required for ${coupon.code}.`,
      400
    );
  }
  const discountAmount = calculateCouponDiscount(coupon, eligibleSubtotal);
  return { coupon, discountAmount };
}

async function placeOrder(userId, payload) {
  const {
    shipping_address,
    delivery_option = 'standard',
    coupon_code = null,
    payment_method = 'card',
    simulate_payment_failure = false,
  } = payload;

  if (!shipping_address || !shipping_address.street_line1 || !shipping_address.city) {
    throw new AppError('Complete shipping address is required.', 400);
  }
  if (!['standard', 'express', 'same_day'].includes(delivery_option)) {
    throw new AppError('Invalid delivery option.', 400);
  }
  if (!['card', 'wallet', 'cod'].includes(payment_method)) {
    throw new AppError('Invalid payment method.', 400);
  }

  if (simulate_payment_failure) {
    throw new AppError('Payment gateway declined the transaction. Please try another method.', 402);
  }

  return db.withTransaction(async (client) => {
    await releaseExpiredReservations(client);

    // Fetch cart items with vendor & variant details
    const cartRes = await client.query(
      `SELECT ci.variant_id, ci.quantity,
              pv.sku, pv.variant_name, pv.price AS regular_price, pv.stock_quantity, pv.reserved_quantity,
              p.id AS product_id, p.title AS product_title, p.vendor_id,
              v.store_name, v.user_id AS vendor_user_id, v.commission_rate
       FROM carts c
       JOIN cart_items ci ON ci.cart_id = c.id
       JOIN product_variants pv ON pv.id = ci.variant_id
       JOIN products p ON p.id = pv.product_id
       JOIN vendors v ON v.id = p.vendor_id
       WHERE c.user_id = $1
       FOR UPDATE OF pv`,
      [userId]
    );
    if (!cartRes.rows.length) {
      throw new AppError('Your cart is empty.', 400);
    }

    // Check active user reservations so we release & deduct properly
    const activeResRows = await client.query(
      `SELECT * FROM stock_reservations WHERE user_id = $1 AND status = 'active' FOR UPDATE`,
      [userId]
    );
    const activeResMap = new Map(activeResRows.rows.map((r) => [r.variant_id, r]));

    const vendorGroups = new Map();
    let orderSubtotal = 0;

    for (const item of cartRes.rows) {
      const existingRes = activeResMap.get(item.variant_id);
      const reservedByUser = existingRes ? existingRes.quantity : 0;
      const availableIncludingMine = item.stock_quantity - item.reserved_quantity + reservedByUser;

      if (availableIncludingMine < item.quantity) {
        throw new AppError(
          `Insufficient stock for ${item.product_title} (${item.variant_name}). Available: ${availableIncludingMine}.`,
          400
        );
      }

      // Check active flash sale
      const fsRes = await client.query(
        `SELECT fsi.id, fsi.flash_price, fsi.allocated_stock, fsi.sold_count
         FROM flash_sale_items fsi
         JOIN flash_sales fs ON fs.id = fsi.flash_sale_id
         WHERE fsi.variant_id = $1 AND fs.is_active = TRUE AND NOW() BETWEEN fs.starts_at AND fs.ends_at
         FOR UPDATE OF fsi`,
        [item.variant_id]
      );

      let unitPrice = Number(item.regular_price);
      let flashSaleItemId = null;
      if (fsRes.rows.length) {
        const fsItem = fsRes.rows[0];
        if (fsItem.sold_count + item.quantity <= fsItem.allocated_stock) {
          unitPrice = Number(fsItem.flash_price);
          flashSaleItemId = fsItem.id;
          await client.query(
            `UPDATE flash_sale_items SET sold_count = sold_count + $1 WHERE id = $2`,
            [item.quantity, fsItem.id]
          );
        }
      }

      // Deduct stock_quantity and release reserved_quantity held by this user
      await client.query(
        `UPDATE product_variants
         SET stock_quantity = stock_quantity - $1,
             reserved_quantity = GREATEST(reserved_quantity - $2, 0),
             updated_at = NOW()
         WHERE id = $3`,
        [item.quantity, reservedByUser, item.variant_id]
      );

      await client.query(
        `UPDATE products SET total_sold = total_sold + $1 WHERE id = $2`,
        [item.quantity, item.product_id]
      );

      if (existingRes) {
        await client.query(`UPDATE stock_reservations SET status = 'converted' WHERE id = $1`, [
          existingRes.id,
        ]);
      }

      const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
      orderSubtotal += lineTotal;

      if (!vendorGroups.has(item.vendor_id)) {
        vendorGroups.set(item.vendor_id, {
          vendor_id: item.vendor_id,
          vendor_user_id: item.vendor_user_id,
          store_name: item.store_name,
          commission_rate: Number(item.commission_rate),
          subtotal: 0,
          items: [],
        });
      }
      const grp = vendorGroups.get(item.vendor_id);
      grp.subtotal = Number((grp.subtotal + lineTotal).toFixed(2));
      grp.items.push({
        ...item,
        unit_price: unitPrice,
        line_total: lineTotal,
        flash_sale_item_id: flashSaleItemId,
      });
    }

    orderSubtotal = Number(orderSubtotal.toFixed(2));
    const shippingFee = calculateShippingFee(delivery_option, orderSubtotal);

    // Validate & apply coupon
    let couponId = null;
    let appliedCouponCode = null;
    let discountAmount = 0;
    let couponVendorId = null;

    if (coupon_code && coupon_code.trim()) {
      const cRes = await client.query(
        `SELECT * FROM coupons
         WHERE UPPER(code) = UPPER($1) AND is_active = TRUE AND NOW() BETWEEN starts_at AND expires_at
         FOR UPDATE`,
        [coupon_code.trim()]
      );
      if (!cRes.rows.length) throw new AppError('Invalid or expired coupon code.', 400);
      const coupon = cRes.rows[0];
      if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
        throw new AppError('Coupon usage limit exceeded.', 400);
      }
      couponVendorId = coupon.vendor_id;
      const eligibleSubtotal = couponVendorId
        ? vendorGroups.get(couponVendorId)?.subtotal || 0
        : orderSubtotal;
      if (eligibleSubtotal < Number(coupon.min_order_amount)) {
        throw new AppError(
          `Minimum eligible subtotal of $${Number(coupon.min_order_amount).toFixed(2)} required for coupon ${coupon.code}.`,
          400
        );
      }
      discountAmount = calculateCouponDiscount(coupon, eligibleSubtotal);
      couponId = coupon.id;
      appliedCouponCode = coupon.code;
      await client.query(`UPDATE coupons SET used_count = used_count + 1 WHERE id = $1`, [coupon.id]);
    }

    const totalAmount = Number(Math.max(orderSubtotal + shippingFee - discountAmount, 0).toFixed(2));
    const orderNumber = `MS-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 899999)}`;
    const paymentStatus = payment_method === 'cod' ? 'pending' : 'paid';
    const paymentReference =
      payment_method === 'cod'
        ? `COD-${Date.now().toString().slice(-6)}`
        : `TXN-${payment_method.toUpperCase()}-${Date.now().toString().slice(-6)}`;

    const orderRes = await client.query(
      `INSERT INTO orders
         (order_number, buyer_id, shipping_address, delivery_option, shipping_fee, coupon_id, coupon_code,
          discount_amount, subtotal_amount, tax_amount, total_amount, payment_method, payment_status, payment_reference)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 0, $10, $11, $12, $13)
       RETURNING *`,
      [
        orderNumber,
        userId,
        JSON.stringify(shipping_address),
        delivery_option,
        shippingFee,
        couponId,
        appliedCouponCode,
        discountAmount,
        orderSubtotal,
        totalAmount,
        payment_method,
        paymentStatus,
        paymentReference,
      ]
    );
    const order = orderRes.rows[0];

    // Split into vendor_orders
    const vendorOrders = [];
    const vendorCount = vendorGroups.size;
    let idx = 1;

    for (const grp of vendorGroups.values()) {
      const subOrderNumber = `${orderNumber}-V${idx++}`;
      const shippingShare = Number((shippingFee / vendorCount).toFixed(2));
      let discountShare = 0;
      if (discountAmount > 0) {
        if (couponVendorId) {
          discountShare = grp.vendor_id === couponVendorId ? discountAmount : 0;
        } else {
          discountShare = Number(((grp.subtotal / orderSubtotal) * discountAmount).toFixed(2));
        }
      }

      const { rate, commission, net } = calculateCommission(grp.subtotal, grp.commission_rate);

      const voRes = await client.query(
        `INSERT INTO vendor_orders
           (sub_order_number, order_id, vendor_id, status, subtotal_amount, shipping_share, discount_share,
            commission_rate, commission_amount, net_vendor_earnings)
         VALUES ($1, $2, $3, 'placed', $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          subOrderNumber,
          order.id,
          grp.vendor_id,
          grp.subtotal,
          shippingShare,
          discountShare,
          rate,
          commission,
          net,
        ]
      );
      const vo = voRes.rows[0];

      for (const item of grp.items) {
        await client.query(
          `INSERT INTO order_items
             (vendor_order_id, product_id, variant_id, flash_sale_item_id, product_title, variant_name, sku, unit_price, quantity, line_total)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            vo.id,
            item.product_id,
            item.variant_id,
            item.flash_sale_item_id,
            item.product_title,
            item.variant_name,
            item.sku,
            item.unit_price,
            item.quantity,
            item.line_total,
          ]
        );
        await notifyLowStockIfNeeded(item.variant_id, client);
      }

      await client.query(
        `INSERT INTO order_status_history (vendor_order_id, previous_status, new_status, changed_by, actor_role, note)
         VALUES ($1, NULL, 'placed', $2, 'buyer', $3)`,
        [vo.id, userId, `Order placed (${payment_method.toUpperCase()} - ${paymentStatus}).`]
      );

      await createNotification(
        {
          userId: grp.vendor_user_id,
          type: 'new_order',
          title: `New Order ${subOrderNumber}`,
          message: `You received a new order worth $${grp.subtotal.toFixed(2)} (${grp.items.length} item(s)).`,
          link: '/vendor/dashboard',
        },
        client
      );

      vendorOrders.push(vo);
    }

    // Clear buyer cart
    await client.query(
      `DELETE FROM cart_items WHERE cart_id = (SELECT id FROM carts WHERE user_id = $1)`,
      [userId]
    );

    await createNotification(
      {
        userId,
        type: 'order_placed',
        title: `Order ${orderNumber} Confirmed`,
        message: `Your order of $${totalAmount.toFixed(2)} has been split into ${vendorOrders.length} vendor shipment(s).`,
        link: '/orders',
      },
      client
    );

    await logAudit(
      {
        actorId: userId,
        actorRole: 'buyer',
        action: 'ORDER_PLACED',
        entityType: 'order',
        entityId: order.id,
        newValues: {
          orderNumber,
          totalAmount,
          paymentMethod: payment_method,
          paymentStatus,
          splitVendorOrders: vendorOrders.map((v) => v.sub_order_number),
        },
      },
      client
    );

    return { order, vendorOrders };
  });
}

async function getBuyerOrders(buyerId) {
  const { rows: orders } = await db.query(
    `SELECT * FROM orders WHERE buyer_id = $1 ORDER BY created_at DESC`,
    [buyerId]
  );
  if (!orders.length) return [];

  const orderIds = orders.map((o) => o.id);
  const { rows: vos } = await db.query(
    `SELECT vo.*, v.store_name, v.slug AS vendor_slug, v.user_id AS vendor_user_id,
            (SELECT json_agg(oi ORDER BY oi.id) FROM order_items oi WHERE oi.vendor_order_id = vo.id) AS items,
            (SELECT row_to_json(s) FROM shipments s WHERE s.vendor_order_id = vo.id) AS shipment,
            (SELECT json_agg(osh ORDER BY osh.created_at ASC) FROM order_status_history osh WHERE osh.vendor_order_id = vo.id) AS history,
            (SELECT row_to_json(rr) FROM return_requests rr WHERE rr.vendor_order_id = vo.id ORDER BY rr.created_at DESC LIMIT 1) AS return_request,
            (SELECT row_to_json(d) FROM disputes d WHERE d.vendor_order_id = vo.id ORDER BY d.created_at DESC LIMIT 1) AS dispute
     FROM vendor_orders vo
     JOIN vendors v ON v.id = vo.vendor_id
     WHERE vo.order_id = ANY($1::int[])
     ORDER BY vo.id ASC`,
    [orderIds]
  );

  const voByOrder = new Map();
  for (const vo of vos) {
    if (!voByOrder.has(vo.order_id)) voByOrder.set(vo.order_id, []);
    voByOrder.get(vo.order_id).push(vo);
  }

  return orders.map((o) => ({
    ...o,
    vendor_orders: voByOrder.get(o.id) || [],
  }));
}

async function cancelVendorOrder(vendorOrderId, actor, reason = 'Cancelled by request') {
  return db.withTransaction(async (client) => {
    const res = await client.query(
      `SELECT vo.*, o.buyer_id, o.payment_status, v.user_id AS vendor_user_id
       FROM vendor_orders vo
       JOIN orders o ON o.id = vo.order_id
       JOIN vendors v ON v.id = vo.vendor_id
       WHERE vo.id = $1
       FOR UPDATE OF vo`,
      [vendorOrderId]
    );
    if (!res.rows.length) throw new AppError('Order not found.', 404);
    const vo = res.rows[0];

    const isBuyerOwner = actor.role === 'buyer' && vo.buyer_id === actor.id;
    const isVendorOwner = actor.role === 'vendor' && vo.vendor_id === actor.vendor_id;
    const isStaff = ['admin', 'operations'].includes(actor.role);

    if (!isBuyerOwner && !isVendorOwner && !isStaff) {
      throw new AppError('You are not authorized to cancel this order.', 403);
    }
    if (vo.status === 'cancelled') {
      throw new AppError('Order is already cancelled.', 400);
    }
    if (isBuyerOwner && !canBuyerCancelStatus(vo.status)) {
      throw new AppError(
        `Buyer cancellation is only allowed before packing (status: placed or confirmed). Current status is "${vo.status}". Please request a return after delivery.`,
        400
      );
    }
    if (!['placed', 'confirmed', 'packed'].includes(vo.status) && !isStaff) {
      throw new AppError(`Cannot cancel order in "${vo.status}" stage.`, 400);
    }

    // Restore stock & flash sale count
    const itemsRes = await client.query(`SELECT * FROM order_items WHERE vendor_order_id = $1`, [vo.id]);
    for (const item of itemsRes.rows) {
      await client.query(
        `UPDATE product_variants SET stock_quantity = stock_quantity + $1 WHERE id = $2`,
        [item.quantity, item.variant_id]
      );
      if (item.flash_sale_item_id) {
        await client.query(
          `UPDATE flash_sale_items SET sold_count = GREATEST(sold_count - $1, 0) WHERE id = $2`,
          [item.quantity, item.flash_sale_item_id]
        );
      }
    }

    const updated = await client.query(
      `UPDATE vendor_orders
       SET status = 'cancelled', cancellation_reason = $1, cancelled_by = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [reason, actor.id, vo.id]
    );

    await client.query(
      `INSERT INTO order_status_history (vendor_order_id, previous_status, new_status, changed_by, actor_role, note)
       VALUES ($1, $2, 'cancelled', $3, $4, $5)`,
      [vo.id, vo.status, actor.id, actor.role, reason]
    );

    await createNotification(
      {
        userId: isBuyerOwner ? vo.vendor_user_id : vo.buyer_id,
        type: 'order_cancelled',
        title: `Order ${vo.sub_order_number} Cancelled`,
        message: `Sub-order ${vo.sub_order_number} was cancelled. Reason: ${reason}`,
        link: isBuyerOwner ? '/vendor/dashboard' : '/orders',
      },
      client
    );

    await logAudit(
      {
        actorId: actor.id,
        actorRole: actor.role,
        action: 'VENDOR_ORDER_CANCELLED',
        entityType: 'vendor_order',
        entityId: vo.id,
        oldValues: { status: vo.status },
        newValues: { status: 'cancelled', reason },
      },
      client
    );

    return updated.rows[0];
  });
}

module.exports = {
  calculateShippingFee,
  calculateCouponDiscount,
  calculateCommission,
  canBuyerCancelStatus,
  reserveCheckoutStock,
  previewCoupon,
  placeOrder,
  getBuyerOrders,
  cancelVendorOrder,
};
