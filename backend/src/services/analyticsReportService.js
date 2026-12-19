const db = require('../config/db');

function toCsv(rows, columns) {
  const escape = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val).replace(/"/g, '""');
    return /[",\n]/.test(str) ? `"${str}"` : str;
  };
  const header = columns.map((c) => escape(c.label)).join(',');
  const lines = rows.map((row) => columns.map((c) => escape(row[c.key])).join(','));
  return [header, ...lines].join('\n');
}

async function getVendorDashboardAnalytics(vendorId) {
  const [kpiRes, statusRes, topProdRes, monthlyRes, lowStockRes] = await Promise.all([
    db.query(
      `SELECT
         COUNT(*)::int AS total_orders,
         COUNT(*) FILTER (WHERE status IN ('placed','confirmed','packed'))::int AS pending_fulfilment,
         COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered_orders,
         COALESCE(SUM(subtotal_amount) FILTER (WHERE status <> 'cancelled'), 0)::numeric(12,2) AS gross_sales,
         COALESCE(SUM(commission_amount) FILTER (WHERE status <> 'cancelled'), 0)::numeric(12,2) AS total_commission,
         COALESCE(SUM(net_vendor_earnings) FILTER (WHERE status <> 'cancelled'), 0)::numeric(12,2) AS net_earnings
       FROM vendor_orders
       WHERE vendor_id = $1`,
      [vendorId]
    ),
    db.query(
      `SELECT status, COUNT(*)::int AS count
       FROM vendor_orders WHERE vendor_id = $1 GROUP BY status ORDER BY count DESC`,
      [vendorId]
    ),
    db.query(
      `SELECT p.id, p.title, SUM(oi.quantity)::int AS units_sold, SUM(oi.line_total)::numeric(12,2) AS revenue
       FROM order_items oi
       JOIN vendor_orders vo ON vo.id = oi.vendor_order_id
       JOIN products p ON p.id = oi.product_id
       WHERE vo.vendor_id = $1 AND vo.status <> 'cancelled'
       GROUP BY p.id, p.title
       ORDER BY revenue DESC
       LIMIT 5`,
      [vendorId]
    ),
    db.query(
      `SELECT TO_CHAR(DATE_TRUNC('day', created_at), 'Mon DD') AS day_label,
              COALESCE(SUM(subtotal_amount), 0)::numeric(12,2) AS sales,
              COUNT(*)::int AS orders
       FROM vendor_orders
       WHERE vendor_id = $1 AND status <> 'cancelled'
       GROUP BY DATE_TRUNC('day', created_at)
       ORDER BY DATE_TRUNC('day', created_at) ASC
       LIMIT 14`,
      [vendorId]
    ),
    db.query(
      `SELECT pv.id, pv.sku, pv.variant_name, pv.stock_quantity, pv.reserved_quantity,
              (pv.stock_quantity - pv.reserved_quantity)::int AS available_stock,
              pv.low_stock_threshold, p.title AS product_title
       FROM product_variants pv
       JOIN products p ON p.id = pv.product_id
       WHERE p.vendor_id = $1 AND (pv.stock_quantity - pv.reserved_quantity) <= pv.low_stock_threshold
       ORDER BY available_stock ASC`,
      [vendorId]
    ),
  ]);

  return {
    kpis: kpiRes.rows[0],
    ordersByStatus: statusRes.rows,
    topProducts: topProdRes.rows,
    salesSeries: monthlyRes.rows,
    lowStockAlerts: lowStockRes.rows,
  };
}

async function getAdminPlatformAnalytics() {
  const [kpiRes, topVendorsRes, topProductsRes, topCustomersRes, categorySalesRes, lowStockRes, salesSeriesRes] =
    await Promise.all([
      db.query(
        `SELECT
           (SELECT COUNT(*)::int FROM users WHERE role = 'buyer') AS total_buyers,
           (SELECT COUNT(*)::int FROM vendors WHERE status = 'approved') AS approved_vendors,
           (SELECT COUNT(*)::int FROM vendors WHERE status IN ('pending','under_review')) AS pending_vendors,
           (SELECT COUNT(*)::int FROM disputes WHERE status IN ('open','under_review')) AS open_disputes,
           (SELECT COUNT(*)::int FROM return_requests WHERE status = 'requested') AS pending_returns,
           COUNT(*)::int AS total_sub_orders,
           COALESCE(SUM(subtotal_amount) FILTER (WHERE status <> 'cancelled'), 0)::numeric(12,2) AS gmv,
           COALESCE(SUM(commission_amount) FILTER (WHERE status <> 'cancelled'), 0)::numeric(12,2) AS platform_commission
         FROM vendor_orders`
      ),
      db.query(
        `SELECT v.id, v.store_name, COUNT(vo.id)::int AS orders_count,
                COALESCE(SUM(vo.subtotal_amount), 0)::numeric(12,2) AS revenue,
                COALESCE(SUM(vo.commission_amount), 0)::numeric(12,2) AS commission
         FROM vendors v
         LEFT JOIN vendor_orders vo ON vo.vendor_id = v.id AND vo.status <> 'cancelled'
         WHERE v.status = 'approved'
         GROUP BY v.id, v.store_name
         ORDER BY revenue DESC
         LIMIT 5`
      ),
      db.query(
        `SELECT p.id, p.title, v.store_name, SUM(oi.quantity)::int AS units_sold,
                SUM(oi.line_total)::numeric(12,2) AS revenue
         FROM order_items oi
         JOIN vendor_orders vo ON vo.id = oi.vendor_order_id
         JOIN products p ON p.id = oi.product_id
         JOIN vendors v ON v.id = p.vendor_id
         WHERE vo.status <> 'cancelled'
         GROUP BY p.id, p.title, v.store_name
         ORDER BY units_sold DESC
         LIMIT 5`
      ),
      db.query(
        `SELECT u.id, u.full_name, u.email, COUNT(o.id)::int AS orders_count,
                COALESCE(SUM(o.total_amount), 0)::numeric(12,2) AS total_spent
         FROM users u
         JOIN orders o ON o.buyer_id = u.id
         GROUP BY u.id, u.full_name, u.email
         ORDER BY total_spent DESC
         LIMIT 5`
      ),
      db.query(
        `SELECT c.name AS category, COALESCE(SUM(oi.line_total), 0)::numeric(12,2) AS revenue
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         LEFT JOIN order_items oi ON oi.product_id = p.id
         GROUP BY c.name
         ORDER BY revenue DESC`
      ),
      db.query(
        `SELECT pv.id, pv.sku, pv.variant_name, (pv.stock_quantity - pv.reserved_quantity)::int AS available_stock,
                pv.low_stock_threshold, p.title AS product_title, v.store_name
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         JOIN vendors v ON v.id = p.vendor_id
         WHERE (pv.stock_quantity - pv.reserved_quantity) <= pv.low_stock_threshold
         ORDER BY available_stock ASC`
      ),
      db.query(
        `SELECT TO_CHAR(DATE_TRUNC('day', created_at), 'Mon DD') AS day_label,
                COALESCE(SUM(subtotal_amount), 0)::numeric(12,2) AS gmv,
                COALESCE(SUM(commission_amount), 0)::numeric(12,2) AS commission
         FROM vendor_orders
         WHERE status <> 'cancelled'
         GROUP BY DATE_TRUNC('day', created_at)
         ORDER BY DATE_TRUNC('day', created_at) ASC
         LIMIT 14`
      ),
    ]);

  return {
    kpis: kpiRes.rows[0],
    topVendors: topVendorsRes.rows,
    topProducts: topProductsRes.rows,
    topCustomers: topCustomersRes.rows,
    categoryRevenue: categorySalesRes.rows,
    lowStockAlerts: lowStockRes.rows,
    salesSeries: salesSeriesRes.rows,
  };
}

async function getAuditLogs(limit = 50) {
  const { rows } = await db.query(
    `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.actor_id
     ORDER BY al.created_at DESC
     LIMIT $1`,
    [Math.min(Number(limit) || 50, 200)]
  );
  return rows;
}

async function generateSalesCommissionReport(actor, format = 'json') {
  const params = [];
  let whereSql = '';
  if (actor.role === 'vendor') {
    params.push(actor.vendor_id);
    whereSql = 'WHERE vo.vendor_id = $1';
  }
  const { rows } = await db.query(
    `SELECT vo.sub_order_number, o.order_number, v.store_name, u.full_name AS buyer_name,
            vo.status, o.payment_method, o.payment_status,
            vo.subtotal_amount, vo.commission_rate, vo.commission_amount, vo.net_vendor_earnings,
            TO_CHAR(vo.created_at, 'YYYY-MM-DD HH24:MI') AS order_date
     FROM vendor_orders vo
     JOIN orders o ON o.id = vo.order_id
     JOIN vendors v ON v.id = vo.vendor_id
     JOIN users u ON u.id = o.buyer_id
     ${whereSql}
     ORDER BY vo.created_at DESC`,
    params
  );

  if (format === 'csv') {
    return toCsv(rows, [
      { key: 'sub_order_number', label: 'Sub-Order #' },
      { key: 'order_number', label: 'Parent Order #' },
      { key: 'store_name', label: 'Vendor' },
      { key: 'buyer_name', label: 'Buyer' },
      { key: 'status', label: 'Fulfilment Status' },
      { key: 'payment_method', label: 'Payment Method' },
      { key: 'payment_status', label: 'Payment Status' },
      { key: 'subtotal_amount', label: 'Gross Amount ($)' },
      { key: 'commission_rate', label: 'Commission (%)' },
      { key: 'commission_amount', label: 'Commission ($)' },
      { key: 'net_vendor_earnings', label: 'Net Earnings ($)' },
      { key: 'order_date', label: 'Order Date' },
    ]);
  }
  return rows;
}

async function generateFulfilmentReturnsReport(actor, format = 'json') {
  const params = [];
  let whereSql = '';
  if (actor.role === 'vendor') {
    params.push(actor.vendor_id);
    whereSql = 'WHERE vo.vendor_id = $1';
  }
  const { rows } = await db.query(
    `SELECT vo.sub_order_number, v.store_name, vo.status AS order_status,
            s.carrier, s.tracking_number, s.status AS shipment_status,
            rr.request_type AS return_type, rr.status AS return_status, rr.reason AS return_reason,
            TO_CHAR(vo.created_at, 'YYYY-MM-DD HH24:MI') AS created_at
     FROM vendor_orders vo
     JOIN vendors v ON v.id = vo.vendor_id
     LEFT JOIN shipments s ON s.vendor_order_id = vo.id
     LEFT JOIN return_requests rr ON rr.vendor_order_id = vo.id
     ${whereSql}
     ORDER BY vo.created_at DESC`,
    params
  );

  if (format === 'csv') {
    return toCsv(rows, [
      { key: 'sub_order_number', label: 'Sub-Order #' },
      { key: 'store_name', label: 'Vendor' },
      { key: 'order_status', label: 'Order Status' },
      { key: 'carrier', label: 'Carrier' },
      { key: 'tracking_number', label: 'Tracking #' },
      { key: 'shipment_status', label: 'Shipment Status' },
      { key: 'return_type', label: 'Return Type' },
      { key: 'return_status', label: 'Return Status' },
      { key: 'return_reason', label: 'Return Reason' },
      { key: 'created_at', label: 'Created At' },
    ]);
  }
  return rows;
}

module.exports = {
  getVendorDashboardAnalytics,
  getAdminPlatformAnalytics,
  getAuditLogs,
  generateSalesCommissionReport,
  generateFulfilmentReturnsReport,
};
