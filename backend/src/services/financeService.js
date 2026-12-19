const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { logAudit } = require('./auditService');
const { createNotification } = require('./notificationService');

async function getVendorLedger(vendorId) {
  const [entriesRes, summaryRes] = await Promise.all([
    db.query(
      `SELECT pl.*, vo.sub_order_number
       FROM payout_ledger pl
       LEFT JOIN vendor_orders vo ON vo.id = pl.vendor_order_id
       WHERE pl.vendor_id = $1
       ORDER BY pl.created_at DESC, pl.id DESC`,
      [vendorId]
    ),
    db.query(
      `SELECT
         COALESCE(SUM(CASE WHEN entry_type = 'credit_sale' THEN amount ELSE 0 END), 0)::numeric(12,2) AS total_earned,
         COALESCE(SUM(CASE WHEN entry_type = 'debit_refund' THEN ABS(amount) ELSE 0 END), 0)::numeric(12,2) AS total_refund_deductions,
         COALESCE(SUM(CASE WHEN entry_type = 'payout_withdrawal' AND status IN ('paid','processing','requested') THEN ABS(amount) ELSE 0 END), 0)::numeric(12,2) AS total_withdrawn_or_pending,
         COALESCE((SELECT balance_after FROM payout_ledger WHERE vendor_id = $1 ORDER BY id DESC LIMIT 1), 0)::numeric(12,2) AS available_balance
       FROM payout_ledger
       WHERE vendor_id = $1`,
      [vendorId]
    ),
  ]);

  return {
    summary: summaryRes.rows[0],
    entries: entriesRes.rows,
  };
}

async function requestPayout(vendorId, userId, amount) {
  const reqAmount = Number(amount);
  if (!reqAmount || reqAmount <= 0) {
    throw new AppError('Withdrawal amount must be greater than 0.', 400);
  }

  return db.withTransaction(async (client) => {
    const balRes = await client.query(
      `SELECT COALESCE((SELECT balance_after FROM payout_ledger WHERE vendor_id = $1 ORDER BY id DESC LIMIT 1), 0) AS bal`,
      [vendorId]
    );
    const currentBal = Number(balRes.rows[0].bal);
    if (reqAmount > currentBal) {
      throw new AppError(`Insufficient payout balance ($${currentBal.toFixed(2)} available).`, 400);
    }
    const nextBal = Number((currentBal - reqAmount).toFixed(2));
    const ref = `PAYOUT-${Date.now().toString().slice(-7)}`;

    const { rows } = await client.query(
      `INSERT INTO payout_ledger (vendor_id, entry_type, amount, balance_after, description, status, payout_reference)
       VALUES ($1, 'payout_withdrawal', $2, $3, $4, 'requested', $5)
       RETURNING *`,
      [vendorId, -reqAmount, nextBal, `Vendor payout withdrawal request (${ref})`, ref]
    );

    await logAudit(
      {
        actorId: userId,
        actorRole: 'vendor',
        action: 'PAYOUT_REQUESTED',
        entityType: 'payout_ledger',
        entityId: rows[0].id,
        newValues: { amount: reqAmount, ref },
      },
      client
    );

    return rows[0];
  });
}

async function listAllPayoutRequests() {
  const { rows } = await db.query(
    `SELECT pl.*, v.store_name, v.bank_account_title, v.bank_iban, v.user_id AS vendor_user_id
     FROM payout_ledger pl
     JOIN vendors v ON v.id = pl.vendor_id
     WHERE pl.entry_type = 'payout_withdrawal'
     ORDER BY pl.created_at DESC`
  );
  return rows;
}

async function processPayoutRequest(ledgerId, actor, status) {
  if (!['processing', 'paid', 'rejected'].includes(status)) {
    throw new AppError('Invalid payout status.', 400);
  }
  return db.withTransaction(async (client) => {
    const res = await client.query(
      `SELECT pl.*, v.user_id AS vendor_user_id
       FROM payout_ledger pl
       JOIN vendors v ON v.id = pl.vendor_id
       WHERE pl.id = $1 AND pl.entry_type = 'payout_withdrawal'
       FOR UPDATE OF pl`,
      [ledgerId]
    );
    if (!res.rows.length) throw new AppError('Payout request not found.', 404);
    const entry = res.rows[0];

    const { rows } = await client.query(
      `UPDATE payout_ledger SET status = $1 WHERE id = $2 RETURNING *`,
      [status, ledgerId]
    );

    if (status === 'rejected' && entry.status !== 'rejected') {
      const balRes = await client.query(
        `SELECT COALESCE((SELECT balance_after FROM payout_ledger WHERE vendor_id = $1 ORDER BY id DESC LIMIT 1), 0) AS bal`,
        [entry.vendor_id]
      );
      const restored = Number((Number(balRes.rows[0].bal) + Math.abs(Number(entry.amount))).toFixed(2));
      await client.query(
        `INSERT INTO payout_ledger (vendor_id, entry_type, amount, balance_after, description, status)
         VALUES ($1, 'credit_sale', $2, $3, $4, 'posted')`,
        [entry.vendor_id, Math.abs(Number(entry.amount)), restored, `Reversed rejected payout ${entry.payout_reference}`]
      );
    }

    await createNotification(
      {
        userId: entry.vendor_user_id,
        type: 'payout_update',
        title: `Payout ${entry.payout_reference}: ${status.toUpperCase()}`,
        message: `Your payout request of $${Math.abs(Number(entry.amount)).toFixed(2)} is now ${status}.`,
        link: '/vendor/dashboard',
      },
      client
    );

    await logAudit(
      {
        actorId: actor.id,
        actorRole: actor.role,
        action: `PAYOUT_${status.toUpperCase()}`,
        entityType: 'payout_ledger',
        entityId: ledgerId,
        newValues: { status },
      },
      client
    );

    return rows[0];
  });
}

async function getInvoice(orderId, actor) {
  const { rows: orders } = await db.query(
    `SELECT o.*, u.full_name AS buyer_name, u.email AS buyer_email, u.phone AS buyer_phone
     FROM orders o
     JOIN users u ON u.id = o.buyer_id
     WHERE o.id = $1`,
    [orderId]
  );
  if (!orders.length) throw new AppError('Order not found.', 404);
  const order = orders[0];

  if (actor.role === 'buyer' && order.buyer_id !== actor.id) {
    throw new AppError('Unauthorized to view this invoice.', 403);
  }

  const { rows: vendorOrders } = await db.query(
    `SELECT vo.*, v.store_name, v.tax_id AS vendor_tax_id, v.business_reg_no,
            (SELECT json_agg(oi ORDER BY oi.id) FROM order_items oi WHERE oi.vendor_order_id = vo.id) AS items
     FROM vendor_orders vo
     JOIN vendors v ON v.id = vo.vendor_id
     WHERE vo.order_id = $1
     ORDER BY vo.id ASC`,
    [order.id]
  );

  if (actor.role === 'vendor') {
    const owned = vendorOrders.filter((vo) => vo.vendor_id === actor.vendor_id);
    if (!owned.length) throw new AppError('Unauthorized to view this invoice.', 403);
    return { ...order, vendor_orders: owned };
  }

  return { ...order, vendor_orders: vendorOrders };
}

module.exports = {
  getVendorLedger,
  requestPayout,
  listAllPayoutRequests,
  processPayoutRequest,
  getInvoice,
};
