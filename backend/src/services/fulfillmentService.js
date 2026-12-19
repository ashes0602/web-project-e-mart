const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { logAudit } = require('./auditService');
const { createNotification } = require('./notificationService');

const ORDER_TRANSITIONS = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['packed', 'shipped', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: ['return_requested'],
  return_requested: ['returned', 'refunded', 'delivered'],
  returned: ['refunded'],
};

async function listVendorOrdersForActor(actor, { status, search } = {}) {
  const params = [];
  const where = [];

  if (actor.role === 'vendor') {
    if (!actor.vendor_id) return [];
    params.push(actor.vendor_id);
    where.push(`vo.vendor_id = $${params.length}`);
  }
  if (status && status !== 'all') {
    params.push(status);
    where.push(`vo.status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    where.push(
      `(vo.sub_order_number ILIKE $${params.length} OR o.order_number ILIKE $${params.length} OR u.full_name ILIKE $${params.length})`
    );
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const { rows } = await db.query(
    `SELECT vo.*, o.order_number, o.shipping_address, o.delivery_option, o.payment_method, o.payment_status,
            u.full_name AS buyer_name, u.email AS buyer_email,
            v.store_name, v.slug AS vendor_slug,
            (SELECT json_agg(oi ORDER BY oi.id) FROM order_items oi WHERE oi.vendor_order_id = vo.id) AS items,
            (SELECT row_to_json(s) FROM shipments s WHERE s.vendor_order_id = vo.id) AS shipment,
            (SELECT json_agg(osh ORDER BY osh.created_at ASC) FROM order_status_history osh WHERE osh.vendor_order_id = vo.id) AS history
     FROM vendor_orders vo
     JOIN orders o ON o.id = vo.order_id
     JOIN users u ON u.id = o.buyer_id
     JOIN vendors v ON v.id = vo.vendor_id
     ${whereSql}
     ORDER BY vo.created_at DESC`,
    params
  );
  return rows;
}

async function advanceOrderStatus(vendorOrderId, actor, { newStatus, note, carrier, tracking_number, tracking_url, estimated_delivery }) {
  return db.withTransaction(async (client) => {
    const res = await client.query(
      `SELECT vo.*, o.buyer_id, v.user_id AS vendor_user_id
       FROM vendor_orders vo
       JOIN orders o ON o.id = vo.order_id
       JOIN vendors v ON v.id = vo.vendor_id
       WHERE vo.id = $1
       FOR UPDATE OF vo`,
      [vendorOrderId]
    );
    if (!res.rows.length) throw new AppError('Vendor sub-order not found.', 404);
    const vo = res.rows[0];

    if (actor.role === 'vendor' && vo.vendor_id !== actor.vendor_id) {
      throw new AppError('Unauthorized to update this vendor order.', 403);
    }

    const allowedNext = ORDER_TRANSITIONS[vo.status] || [];
    if (!allowedNext.includes(newStatus)) {
      throw new AppError(
        `Invalid status transition from "${vo.status}" to "${newStatus}". Allowed: ${allowedNext.join(', ') || 'none'}.`,
        400
      );
    }

    const { rows: updatedRows } = await client.query(
      `UPDATE vendor_orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [newStatus, vo.id]
    );

    await client.query(
      `INSERT INTO order_status_history (vendor_order_id, previous_status, new_status, changed_by, actor_role, note)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [vo.id, vo.status, newStatus, actor.id, actor.role, note || `Order moved to ${newStatus}`]
    );

    // Handle Shipment upsert when shipped / out_for_delivery / delivered
    if (['shipped', 'out_for_delivery', 'delivered'].includes(newStatus)) {
      const shipmentStatus =
        newStatus === 'shipped'
          ? 'in_transit'
          : newStatus === 'out_for_delivery'
          ? 'out_for_delivery'
          : 'delivered';

      const existingShip = await client.query(`SELECT id FROM shipments WHERE vendor_order_id = $1`, [vo.id]);
      if (existingShip.rows.length) {
        await client.query(
          `UPDATE shipments
           SET carrier = COALESCE($1, carrier),
               tracking_number = COALESCE($2, tracking_number),
               tracking_url = COALESCE($3, tracking_url),
               status = $4,
               delivered_at = CASE WHEN $4 = 'delivered' THEN NOW() ELSE delivered_at END,
               updated_by = $5,
               updated_at = NOW()
           WHERE vendor_order_id = $6`,
          [carrier || null, tracking_number || null, tracking_url || null, shipmentStatus, actor.id, vo.id]
        );
      } else {
        const autoTracking = tracking_number || `MS-${Date.now().toString().slice(-8)}`;
        await client.query(
          `INSERT INTO shipments (vendor_order_id, carrier, tracking_number, tracking_url, status, estimated_delivery, shipped_at, delivered_at, updated_by)
           VALUES ($1, $2, $3, $4, $5, $6, NOW(), CASE WHEN $5 = 'delivered' THEN NOW() ELSE NULL END, $7)`,
          [
            vo.id,
            carrier || 'MarketSphere Logistics',
            autoTracking,
            tracking_url || `https://track.marketsphere.local/${autoTracking}`,
            shipmentStatus,
            estimated_delivery || new Date(Date.now() + 3 * 86400000),
            actor.id,
          ]
        );
      }
    }

    // Credit vendor payout ledger upon delivery
    if (newStatus === 'delivered') {
      const alreadyCredited = await client.query(
        `SELECT id FROM payout_ledger WHERE vendor_order_id = $1 AND entry_type = 'credit_sale'`,
        [vo.id]
      );
      if (!alreadyCredited.rows.length) {
        const balRes = await client.query(
          `SELECT COALESCE((SELECT balance_after FROM payout_ledger WHERE vendor_id = $1 ORDER BY id DESC LIMIT 1), 0) AS bal`,
          [vo.vendor_id]
        );
        const currentBalance = Number(balRes.rows[0].bal);
        const netEarnings = Number(vo.net_vendor_earnings);
        const nextBalance = Number((currentBalance + netEarnings).toFixed(2));
        await client.query(
          `INSERT INTO payout_ledger (vendor_id, vendor_order_id, entry_type, amount, balance_after, description, status)
           VALUES ($1, $2, 'credit_sale', $3, $4, $5, 'posted')`,
          [
            vo.vendor_id,
            vo.id,
            netEarnings,
            nextBalance,
            `Net earnings for delivered order ${vo.sub_order_number} (${vo.commission_rate}% commission deducted)`,
          ]
        );
      }
    }

    await createNotification(
      {
        userId: vo.buyer_id,
        type: 'order_status',
        title: `Order ${vo.sub_order_number}: ${newStatus.replace(/_/g, ' ').toUpperCase()}`,
        message: note || `Your order status is now "${newStatus.replace(/_/g, ' ')}".`,
        link: '/orders',
      },
      client
    );

    await logAudit(
      {
        actorId: actor.id,
        actorRole: actor.role,
        action: `ORDER_STATUS_${newStatus.toUpperCase()}`,
        entityType: 'vendor_order',
        entityId: vo.id,
        oldValues: { status: vo.status },
        newValues: { status: newStatus, tracking_number, note },
      },
      client
    );

    return updatedRows[0];
  });
}

async function createReturnRequest(buyerId, { vendor_order_id, request_type, reason, description }, files = []) {
  return db.withTransaction(async (client) => {
    const voRes = await client.query(
      `SELECT vo.*, o.buyer_id, v.user_id AS vendor_user_id
       FROM vendor_orders vo
       JOIN orders o ON o.id = vo.order_id
       JOIN vendors v ON v.id = vo.vendor_id
       WHERE vo.id = $1
       FOR UPDATE OF vo`,
      [vendor_order_id]
    );
    if (!voRes.rows.length) throw new AppError('Order not found.', 404);
    const vo = voRes.rows[0];
    if (vo.buyer_id !== buyerId) throw new AppError('Unauthorized.', 403);
    if (vo.status !== 'delivered') {
      throw new AppError('Return/replacement requests can only be created for delivered orders.', 400);
    }

    const evidenceUrls = files.map((f) => `/uploads/returns/${f.filename}`);
    const rrRes = await client.query(
      `INSERT INTO return_requests (vendor_order_id, buyer_id, request_type, reason, description, evidence_images, status, refund_amount)
       VALUES ($1, $2, $3, $4, $5, $6, 'requested', $7)
       RETURNING *`,
      [
        vo.id,
        buyerId,
        request_type,
        reason,
        description || '',
        JSON.stringify(evidenceUrls),
        request_type === 'refund' ? Number(vo.subtotal_amount) : 0,
      ]
    );
    const rr = rrRes.rows[0];

    await client.query(
      `INSERT INTO return_status_history (return_request_id, previous_status, new_status, changed_by, note)
       VALUES ($1, NULL, 'requested', $2, $3)`,
      [rr.id, buyerId, reason]
    );

    await client.query(`UPDATE vendor_orders SET status = 'return_requested', updated_at = NOW() WHERE id = $1`, [
      vo.id,
    ]);
    await client.query(
      `INSERT INTO order_status_history (vendor_order_id, previous_status, new_status, changed_by, actor_role, note)
       VALUES ($1, 'delivered', 'return_requested', $2, 'buyer', $3)`,
      [vo.id, buyerId, `Requested ${request_type}: ${reason}`]
    );

    await createNotification(
      {
        userId: vo.vendor_user_id,
        type: 'return_requested',
        title: `Return Requested for ${vo.sub_order_number}`,
        message: `Buyer requested a ${request_type}: ${reason}`,
        link: '/vendor/dashboard',
      },
      client
    );

    await logAudit(
      {
        actorId: buyerId,
        actorRole: 'buyer',
        action: 'RETURN_REQUEST_CREATED',
        entityType: 'return_request',
        entityId: rr.id,
        newValues: { vendor_order_id: vo.id, request_type, reason },
      },
      client
    );

    return rr;
  });
}

async function listReturnRequests(actor) {
  const params = [];
  let whereSql = '';
  if (actor.role === 'buyer') {
    params.push(actor.id);
    whereSql = 'WHERE rr.buyer_id = $1';
  } else if (actor.role === 'vendor') {
    params.push(actor.vendor_id);
    whereSql = 'WHERE vo.vendor_id = $1';
  }

  const { rows } = await db.query(
    `SELECT rr.*, vo.sub_order_number, vo.subtotal_amount, vo.vendor_id,
            v.store_name, u.full_name AS buyer_name,
            (SELECT json_agg(rsh ORDER BY rsh.created_at ASC) FROM return_status_history rsh WHERE rsh.return_request_id = rr.id) AS history
     FROM return_requests rr
     JOIN vendor_orders vo ON vo.id = rr.vendor_order_id
     JOIN vendors v ON v.id = vo.vendor_id
     JOIN users u ON u.id = rr.buyer_id
     ${whereSql}
     ORDER BY rr.created_at DESC`,
    params
  );
  return rows;
}

async function updateReturnStatus(returnId, actor, { newStatus, resolution_note }) {
  const allowed = ['approved', 'rejected', 'item_received', 'refunded', 'replacement_shipped'];
  if (!allowed.includes(newStatus)) {
    throw new AppError(`Invalid return status. Allowed: ${allowed.join(', ')}`, 400);
  }

  return db.withTransaction(async (client) => {
    const res = await client.query(
      `SELECT rr.*, vo.vendor_id, vo.sub_order_number, vo.order_id, vo.net_vendor_earnings
       FROM return_requests rr
       JOIN vendor_orders vo ON vo.id = rr.vendor_order_id
       WHERE rr.id = $1
       FOR UPDATE OF rr`,
      [returnId]
    );
    if (!res.rows.length) throw new AppError('Return request not found.', 404);
    const rr = res.rows[0];

    if (actor.role === 'vendor' && rr.vendor_id !== actor.vendor_id) {
      throw new AppError('Unauthorized to update this return request.', 403);
    }

    const updated = await client.query(
      `UPDATE return_requests
       SET status = $1, resolution_note = COALESCE($2, resolution_note), handled_by = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [newStatus, resolution_note || null, actor.id, rr.id]
    );

    await client.query(
      `INSERT INTO return_status_history (return_request_id, previous_status, new_status, changed_by, note)
       VALUES ($1, $2, $3, $4, $5)`,
      [rr.id, rr.status, newStatus, actor.id, resolution_note || `Updated to ${newStatus}`]
    );

    if (newStatus === 'refunded') {
      await client.query(`UPDATE vendor_orders SET status = 'refunded', updated_at = NOW() WHERE id = $1`, [
        rr.vendor_order_id,
      ]);
      // Debit vendor ledger if already credited
      const balRes = await client.query(
        `SELECT COALESCE((SELECT balance_after FROM payout_ledger WHERE vendor_id = $1 ORDER BY id DESC LIMIT 1), 0) AS bal`,
        [rr.vendor_id]
      );
      const currentBal = Number(balRes.rows[0].bal);
      const debit = Number(rr.net_vendor_earnings);
      await client.query(
        `INSERT INTO payout_ledger (vendor_id, vendor_order_id, entry_type, amount, balance_after, description, status)
         VALUES ($1, $2, 'debit_refund', $3, $4, $5, 'posted')`,
        [
          rr.vendor_id,
          rr.vendor_order_id,
          -debit,
          Number((currentBal - debit).toFixed(2)),
          `Refund deduction for ${rr.sub_order_number}`,
        ]
      );
    } else if (newStatus === 'item_received' || newStatus === 'replacement_shipped') {
      await client.query(`UPDATE vendor_orders SET status = 'returned', updated_at = NOW() WHERE id = $1`, [
        rr.vendor_order_id,
      ]);
    }

    await createNotification(
      {
        userId: rr.buyer_id,
        type: 'return_update',
        title: `Return #${rr.id}: ${newStatus.replace(/_/g, ' ').toUpperCase()}`,
        message: resolution_note || `Your return request for ${rr.sub_order_number} is now ${newStatus}.`,
        link: '/orders',
      },
      client
    );

    await logAudit(
      {
        actorId: actor.id,
        actorRole: actor.role,
        action: `RETURN_${newStatus.toUpperCase()}`,
        entityType: 'return_request',
        entityId: rr.id,
        oldValues: { status: rr.status },
        newValues: { status: newStatus, resolution_note },
      },
      client
    );

    return updated.rows[0];
  });
}

async function createDispute(actor, { vendor_order_id, return_request_id, category, description }) {
  const voRes = await db.query(
    `SELECT vo.*, o.buyer_id FROM vendor_orders vo JOIN orders o ON o.id = vo.order_id WHERE vo.id = $1`,
    [vendor_order_id]
  );
  if (!voRes.rows.length) throw new AppError('Order not found.', 404);
  const vo = voRes.rows[0];
  if (actor.role === 'buyer' && vo.buyer_id !== actor.id) {
    throw new AppError('Unauthorized.', 403);
  }
  const { rows } = await db.query(
    `INSERT INTO disputes (vendor_order_id, return_request_id, raised_by, against_vendor_id, category, description, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'open')
     RETURNING *`,
    [vo.id, return_request_id || null, actor.id, vo.vendor_id, category, description]
  );
  await logAudit({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'DISPUTE_OPENED',
    entityType: 'dispute',
    entityId: rows[0].id,
    newValues: { vendor_order_id: vo.id, category },
  });
  return rows[0];
}

async function listDisputes(actor) {
  const params = [];
  let whereSql = '';
  if (actor.role === 'buyer') {
    params.push(actor.id);
    whereSql = 'WHERE d.raised_by = $1';
  } else if (actor.role === 'vendor') {
    params.push(actor.vendor_id);
    whereSql = 'WHERE d.against_vendor_id = $1';
  }
  const { rows } = await db.query(
    `SELECT d.*, vo.sub_order_number, v.store_name, u.full_name AS raised_by_name
     FROM disputes d
     JOIN vendor_orders vo ON vo.id = d.vendor_order_id
     JOIN vendors v ON v.id = d.against_vendor_id
     JOIN users u ON u.id = d.raised_by
     ${whereSql}
     ORDER BY d.created_at DESC`,
    params
  );
  return rows;
}

async function resolveDispute(disputeId, actor, { status, resolution_note }) {
  const allowed = ['under_review', 'resolved_buyer_favor', 'resolved_vendor_favor', 'closed'];
  if (!allowed.includes(status)) {
    throw new AppError(`Invalid dispute status. Allowed: ${allowed.join(', ')}`, 400);
  }
  return db.withTransaction(async (client) => {
    const existing = await client.query(`SELECT * FROM disputes WHERE id = $1 FOR UPDATE`, [disputeId]);
    if (!existing.rows.length) throw new AppError('Dispute not found.', 404);
    const dispute = existing.rows[0];

    const { rows } = await client.query(
      `UPDATE disputes
       SET status = $1, resolution_note = $2, resolved_by = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, resolution_note || null, actor.id, disputeId]
    );

    if (status === 'resolved_buyer_favor') {
      await client.query(`UPDATE vendor_orders SET status = 'refunded', updated_at = NOW() WHERE id = $1`, [
        dispute.vendor_order_id,
      ]);
    }

    await createNotification(
      {
        userId: dispute.raised_by,
        type: 'dispute_resolved',
        title: `Dispute #${dispute.id} Updated`,
        message: `Dispute status: ${status.replace(/_/g, ' ')}. ${resolution_note || ''}`,
        link: '/orders',
      },
      client
    );

    await logAudit(
      {
        actorId: actor.id,
        actorRole: actor.role,
        action: `DISPUTE_${status.toUpperCase()}`,
        entityType: 'dispute',
        entityId: disputeId,
        oldValues: { status: dispute.status },
        newValues: { status, resolution_note },
      },
      client
    );

    return rows[0];
  });
}

module.exports = {
  listVendorOrdersForActor,
  advanceOrderStatus,
  createReturnRequest,
  listReturnRequests,
  updateReturnStatus,
  createDispute,
  listDisputes,
  resolveDispute,
};
