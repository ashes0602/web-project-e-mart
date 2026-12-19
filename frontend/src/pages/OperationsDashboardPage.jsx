import { useEffect, useState } from 'react';
import { AlertTriangle, Download, PackageCheck, RotateCcw, Shield, Truck } from 'lucide-react';
import { apiFetch, downloadCsvReport } from '../api/client';
import { useToast } from '../context/ToastContext';
import KpiCard from '../components/common/KpiCard';
import StatusBadge from '../components/common/StatusBadge';
import { BarChart } from '../components/common/SimpleCharts';

export default function OperationsDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('orders');
  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  async function loadAll() {
    try {
      const [ana, ord, ret, aud] = await Promise.all([
        apiFetch('/analytics/platform'),
        apiFetch('/fulfillment/vendor-orders'),
        apiFetch('/fulfillment/returns'),
        apiFetch('/analytics/audit-logs?limit=40'),
      ]);
      setAnalytics(ana.data);
      setOrders(ord.data || []);
      setReturns(ret.data || []);
      setAuditLogs(aud.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  useEffect(() => {
    loadAll();
    const onLive = () => loadAll();
    window.addEventListener('marketsphere:live-update', onLive);
    return () => window.removeEventListener('marketsphere:live-update', onLive);
  }, []);

  async function moveOrder(voId, status) {
    try {
      await apiFetch(`/fulfillment/vendor-orders/${voId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      showToast(`Order marked ${status}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function moveReturn(retId, status) {
    try {
      await apiFetch(`/fulfillment/returns/${retId}/status`, {
        method: 'PATCH',
        body: { status, resolution_note: `Processed by Operations (${status})` },
      });
      showToast(`Return request updated to ${status}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="container page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0 }}>Operations & Fulfilment Control</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)' }}>
            Manage shipments, delivery milestones, returns/replacements, and stock alerts.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadCsvReport('/analytics/reports/fulfilment-returns?format=csv', 'fulfilment-returns-report.csv')
            }
          >
            <Download size={14} /> Fulfilment & Returns CSV
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadCsvReport('/analytics/reports/sales-commission?format=csv', 'platform-sales-report.csv')
            }
          >
            <Download size={14} /> Sales CSV
          </button>
        </div>
      </div>

      {analytics && (
        <div className="grid grid-4" style={{ marginBottom: 24 }}>
          <KpiCard title="Total Sub-Orders" value={analytics.kpis.total_sub_orders} icon={Truck} />
          <KpiCard title="Pending Returns" value={analytics.kpis.pending_returns} icon={RotateCcw} accent="#f59e0b" />
          <KpiCard title="Low Stock SKUs" value={analytics.lowStockAlerts.length} icon={AlertTriangle} accent="#dc2626" />
          <KpiCard title="Platform GMV" value={`$${Number(analytics.kpis.gmv).toFixed(2)}`} icon={PackageCheck} accent="#059669" />
        </div>
      )}

      <div className="tabs">
        <button className={`tab-btn ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
          Active Shipments & Orders ({orders.length})
        </button>
        <button className={`tab-btn ${tab === 'returns' ? 'active' : ''}`} onClick={() => setTab('returns')}>
          Returns & Refunds ({returns.length})
        </button>
        <button className={`tab-btn ${tab === 'stock' ? 'active' : ''}`} onClick={() => setTab('stock')}>
          Platform Low-Stock Alerts
        </button>
        <button className={`tab-btn ${tab === 'audit' ? 'active' : ''}`} onClick={() => setTab('audit')}>
          Audit Trail
        </button>
      </div>

      {tab === 'orders' && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Sub-Order</th>
                  <th>Vendor</th>
                  <th>Buyer</th>
                  <th>Tracking</th>
                  <th>Status</th>
                  <th>Ops Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((vo) => (
                  <tr key={vo.id}>
                    <td><strong>{vo.sub_order_number}</strong></td>
                    <td>{vo.store_name}</td>
                    <td>{vo.buyer_name}</td>
                    <td style={{ fontSize: '0.82rem' }}>
                      {vo.shipment ? `${vo.shipment.carrier}: ${vo.shipment.tracking_number}` : 'Not shipped'}
                    </td>
                    <td><StatusBadge status={vo.status} /></td>
                    <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {vo.status === 'shipped' && (
                        <button className="btn btn-primary btn-sm" onClick={() => moveOrder(vo.id, 'out_for_delivery')}>
                          Out for Delivery
                        </button>
                      )}
                      {['shipped', 'out_for_delivery'].includes(vo.status) && (
                        <button className="btn btn-success btn-sm" onClick={() => moveOrder(vo.id, 'delivered')}>
                          Mark Delivered
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'returns' && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Return #</th>
                  <th>Order</th>
                  <th>Vendor</th>
                  <th>Type & Reason</th>
                  <th>Status</th>
                  <th>Workflow Action</th>
                </tr>
              </thead>
              <tbody>
                {returns.map((r) => (
                  <tr key={r.id}>
                    <td>#{r.id}</td>
                    <td><strong>{r.sub_order_number}</strong></td>
                    <td>{r.store_name}</td>
                    <td>{r.request_type}: {r.reason}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      {r.status === 'requested' && (
                        <button className="btn btn-primary btn-sm" onClick={() => moveReturn(r.id, 'approved')}>
                          Approve
                        </button>
                      )}
                      {r.status === 'approved' && (
                        <button className="btn btn-primary btn-sm" onClick={() => moveReturn(r.id, 'item_received')}>
                          Item Received
                        </button>
                      )}
                      {r.status === 'item_received' && (
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => moveReturn(r.id, r.request_type === 'refund' ? 'refunded' : 'replacement_shipped')}
                        >
                          {r.request_type === 'refund' ? 'Issue Refund' : 'Ship Replacement'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'stock' && analytics && (
        <div className="grid grid-2">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Low-Stock SKUs Across Vendors</h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Vendor</th>
                    <th>SKU</th>
                    <th>Product</th>
                    <th>Available</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.lowStockAlerts.map((a) => (
                    <tr key={a.id}>
                      <td>{a.store_name}</td>
                      <td><code>{a.sku}</code></td>
                      <td>{a.product_title} ({a.variant_name})</td>
                      <td><strong style={{ color: 'var(--danger)' }}>{a.available_stock}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Category Revenue Breakdown</h3>
            <BarChart data={analytics.categoryRevenue} labelKey="category" valueKey="revenue" />
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 12 }}>
            <Shield size={16} style={{ verticalAlign: 'middle' }} /> System Audit Trail
          </h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td style={{ fontSize: '0.78rem' }}>{new Date(l.created_at).toLocaleString()}</td>
                    <td>{l.actor_name || 'System'} ({l.actor_role})</td>
                    <td><code>{l.action}</code></td>
                    <td>{l.entity_type} #{l.entity_id}</td>
                    <td style={{ fontSize: '0.78rem' }}>{JSON.stringify(l.new_values)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
