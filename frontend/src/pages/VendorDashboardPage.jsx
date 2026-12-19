import { useEffect, useState } from 'react';
import { AlertTriangle, DollarSign, Download, MessageSquare, Package, Plus, ShoppingBag, Truck, Upload } from 'lucide-react';
import { apiFetch, downloadCsvReport } from '../api/client';
import { useToast } from '../context/ToastContext';
import KpiCard from '../components/common/KpiCard';
import StatusBadge from '../components/common/StatusBadge';
import { BarChart, SparklineAreaChart } from '../components/common/SimpleCharts';
import Modal from '../components/common/Modal';
import OrderChatDrawer from '../components/chat/OrderChatDrawer';

export default function VendorDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('overview');
  const [profile, setProfile] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [taxonomies, setTaxonomies] = useState({ categories: [], brands: [], tags: [] });
  const [ledger, setLedger] = useState({ summary: {}, entries: [] });
  const [returns, setReturns] = useState([]);

  const [chatOrder, setChatOrder] = useState(null);
  const [shipModalVo, setShipModalVo] = useState(null);
  const [shipForm, setShipForm] = useState({ carrier: 'TCS Express', tracking_number: '', note: '' });
  const [payoutAmount, setPayoutAmount] = useState('');
  const [docFile, setDocFile] = useState(null);

  const [newProdModal, setNewProdModal] = useState(false);
  const [prodForm, setProdForm] = useState({
    title: '',
    description: '',
    category_id: '',
    brand_id: '',
    sku: '',
    variant_name: 'Standard',
    price: '',
    stock_quantity: '20',
    low_stock_threshold: '5',
    files: [],
  });

  async function loadAll() {
    try {
      const [prof, ana, ord, prod, tax, led, ret] = await Promise.all([
        apiFetch('/vendors/me/profile'),
        apiFetch('/analytics/vendor'),
        apiFetch('/fulfillment/vendor-orders'),
        apiFetch('/products/vendor/mine?limit=50'),
        apiFetch('/products/taxonomies'),
        apiFetch('/finance/ledger'),
        apiFetch('/fulfillment/returns'),
      ]);
      setProfile(prof.data);
      setAnalytics(ana.data);
      setOrders(ord.data || []);
      setProducts(prod.items || []);
      setTaxonomies(tax.data);
      setLedger(led.data);
      setReturns(ret.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function updateOrderStatus(voId, newStatus, extra = {}) {
    try {
      await apiFetch(`/fulfillment/vendor-orders/${voId}/status`, {
        method: 'PATCH',
        body: { status: newStatus, ...extra },
      });
      showToast(`Order updated to ${newStatus}`, 'success');
      setShipModalVo(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleCreateProduct(e) {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('title', prodForm.title);
      fd.append('description', prodForm.description);
      fd.append('category_id', prodForm.category_id);
      if (prodForm.brand_id) fd.append('brand_id', prodForm.brand_id);
      fd.append(
        'variants',
        JSON.stringify([
          {
            sku: prodForm.sku,
            variant_name: prodForm.variant_name,
            price: Number(prodForm.price),
            stock_quantity: Number(prodForm.stock_quantity),
            low_stock_threshold: Number(prodForm.low_stock_threshold),
          },
        ])
      );
      for (const f of prodForm.files) fd.append('images', f);

      await apiFetch('/products', { method: 'POST', body: fd });
      showToast('Product published to catalog!', 'success');
      setNewProdModal(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleUpdateVerification(e) {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('store_name', profile.store_name || '');
      fd.append('description', profile.description || '');
      fd.append('business_reg_no', profile.business_reg_no || '');
      fd.append('tax_id', profile.tax_id || '');
      fd.append('bank_account_title', profile.bank_account_title || '');
      fd.append('bank_iban', profile.bank_iban || '');
      if (docFile) fd.append('verification_doc', docFile);

      await apiFetch('/vendors/me/profile', { method: 'PUT', body: fd });
      showToast('Store verification details submitted!', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleRequestPayout(e) {
    e.preventDefault();
    try {
      await apiFetch('/finance/payouts', { method: 'POST', body: { amount: Number(payoutAmount) } });
      showToast('Payout withdrawal request submitted!', 'success');
      setPayoutAmount('');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleReturnAction(retId, status) {
    const resolution_note = window.prompt(`Resolution note for marking return as ${status}:`, '');
    try {
      await apiFetch(`/fulfillment/returns/${retId}/status`, {
        method: 'PATCH',
        body: { status, resolution_note },
      });
      showToast(`Return updated to ${status}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="container page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0 }}>Vendor Portal — {profile?.store_name || 'Loading...'}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
            <StatusBadge status={profile?.status} />
            <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
              Platform Commission Rate: <strong>{profile?.commission_rate}%</strong>
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadCsvReport('/analytics/reports/sales-commission?format=csv', 'vendor-sales-report.csv')
            }
          >
            <Download size={14} /> Sales CSV Report
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setNewProdModal(true)}
            disabled={profile?.status !== 'approved'}
          >
            <Plus size={14} /> Add Product
          </button>
        </div>
      </div>

      <div className="tabs">
        {[
          { id: 'overview', label: 'Overview & Analytics' },
          { id: 'orders', label: `Orders (${orders.length})` },
          { id: 'products', label: `Catalog (${products.length})` },
          { id: 'returns', label: `Returns (${returns.length})` },
          { id: 'payouts', label: 'Earnings & Payouts' },
          { id: 'profile', label: 'Verification & Profile' },
        ].map((t) => (
          <button key={t.id} className={`tab-btn ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && analytics && (
        <>
          <div className="grid grid-4" style={{ marginBottom: 24 }}>
            <KpiCard title="Gross Sales" value={`$${Number(analytics.kpis.gross_sales).toFixed(2)}`} icon={DollarSign} />
            <KpiCard title="Net Earnings" value={`$${Number(analytics.kpis.net_earnings).toFixed(2)}`} subtitle={`Commission: $${Number(analytics.kpis.total_commission).toFixed(2)}`} icon={ShoppingBag} accent="#059669" />
            <KpiCard title="Pending Fulfilment" value={analytics.kpis.pending_fulfilment} subtitle={`Total Orders: ${analytics.kpis.total_orders}`} icon={Package} accent="#f59e0b" />
            <KpiCard title="Low Stock Alerts" value={analytics.lowStockAlerts.length} icon={AlertTriangle} accent="#dc2626" />
          </div>

          <div className="grid grid-2" style={{ marginBottom: 24 }}>
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 12 }}>Daily Sales Trend ($)</h3>
              <SparklineAreaChart data={analytics.salesSeries} labelKey="day_label" valueKey="sales" />
            </div>
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 12 }}>Top Selling Products</h3>
              <BarChart data={analytics.topProducts} labelKey="title" valueKey="revenue" color="#059669" />
            </div>
          </div>

          {analytics.lowStockAlerts.length > 0 && (
            <div className="card" style={{ borderColor: '#fecaca', background: '#fef2f2' }}>
              <h3 className="card-title" style={{ color: '#b91c1c', marginBottom: 10 }}>
                <AlertTriangle size={16} style={{ verticalAlign: 'middle' }} /> Low-Stock Inventory Alerts
              </h3>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Product / Variant</th>
                      <th>Available</th>
                      <th>Threshold</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.lowStockAlerts.map((a) => (
                      <tr key={a.id}>
                        <td><code>{a.sku}</code></td>
                        <td>{a.product_title} ({a.variant_name})</td>
                        <td><strong style={{ color: '#dc2626' }}>{a.available_stock}</strong></td>
                        <td>{a.low_stock_threshold}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'orders' && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Sub-Order</th>
                  <th>Buyer</th>
                  <th>Items</th>
                  <th>Net Earnings</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((vo) => (
                  <tr key={vo.id}>
                    <td>
                      <strong>{vo.sub_order_number}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-subtle)' }}>
                        {new Date(vo.created_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td>{vo.buyer_name}</td>
                    <td>
                      {vo.items?.map((i) => (
                        <div key={i.id} style={{ fontSize: '0.82rem' }}>
                          {i.product_title} × {i.quantity}
                        </div>
                      ))}
                    </td>
                    <td>
                      <strong>${Number(vo.net_vendor_earnings).toFixed(2)}</strong>
                      <div style={{ fontSize: '0.74rem', color: 'var(--ink-subtle)' }}>
                        Gross ${Number(vo.subtotal_amount).toFixed(2)}
                      </div>
                    </td>
                    <td><StatusBadge status={vo.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {vo.status === 'placed' && (
                          <button className="btn btn-primary btn-sm" onClick={() => updateOrderStatus(vo.id, 'confirmed')}>
                            Confirm
                          </button>
                        )}
                        {vo.status === 'confirmed' && (
                          <button className="btn btn-primary btn-sm" onClick={() => updateOrderStatus(vo.id, 'packed')}>
                            Mark Packed
                          </button>
                        )}
                        {['confirmed', 'packed'].includes(vo.status) && (
                          <button className="btn btn-success btn-sm" onClick={() => setShipModalVo(vo)}>
                            <Truck size={13} /> Ship
                          </button>
                        )}
                        <button className="btn btn-secondary btn-sm" onClick={() => setChatOrder(vo)}>
                          <MessageSquare size={13} /> Chat
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price Range</th>
                  <th>Available Stock</th>
                  <th>Sold</th>
                  <th>Moderation</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.title}</strong></td>
                    <td>{p.category_name}</td>
                    <td>${Number(p.min_price).toFixed(2)}</td>
                    <td>{p.available_stock}</td>
                    <td>{p.total_sold}</td>
                    <td><StatusBadge status={p.moderation_status} /></td>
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
                  <th>Order</th>
                  <th>Buyer</th>
                  <th>Type & Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {returns.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.sub_order_number}</strong></td>
                    <td>{r.buyer_name}</td>
                    <td>
                      <strong style={{ textTransform: 'capitalize' }}>{r.request_type}</strong>: {r.reason}
                    </td>
                    <td><StatusBadge status={r.status} /></td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      {r.status === 'requested' && (
                        <>
                          <button className="btn btn-success btn-sm" onClick={() => handleReturnAction(r.id, 'approved')}>
                            Approve
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleReturnAction(r.id, 'rejected')}>
                            Reject
                          </button>
                        </>
                      )}
                      {r.status === 'approved' && (
                        <button className="btn btn-primary btn-sm" onClick={() => handleReturnAction(r.id, 'item_received')}>
                          Mark Item Received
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

      {tab === 'payouts' && (
        <div className="grid" style={{ gridTemplateColumns: '0.9fr 1.5fr', alignItems: 'start' }}>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Seller Earnings Balance</h3>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--success)', marginBottom: 8 }}>
              ${Number(ledger.summary.available_balance || 0).toFixed(2)}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginBottom: 16 }}>
              Total Earned: ${Number(ledger.summary.total_earned || 0).toFixed(2)} • Withdrawn/Pending: $
              {Number(ledger.summary.total_withdrawn_or_pending || 0).toFixed(2)}
            </div>
            <form onSubmit={handleRequestPayout}>
              <div className="field">
                <label>Withdraw Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  className="input"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                />
              </div>
              <button className="btn btn-primary" style={{ width: '100%' }}>
                Request Payout Withdrawal
              </button>
            </form>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Payout Ledger</h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Balance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.entries.map((e) => (
                    <tr key={e.id}>
                      <td><StatusBadge status={e.entry_type} /></td>
                      <td style={{ fontSize: '0.83rem' }}>{e.description}</td>
                      <td style={{ fontWeight: 700, color: Number(e.amount) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                        {Number(e.amount) >= 0 ? '+' : ''}${Number(e.amount).toFixed(2)}
                      </td>
                      <td>${Number(e.balance_after).toFixed(2)}</td>
                      <td><StatusBadge status={e.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'profile' && profile && (
        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <form className="card" onSubmit={handleUpdateVerification}>
            <h3 className="card-title" style={{ marginBottom: 12 }}>Vendor Verification & Store Profile</h3>
            <div className="field">
              <label>Store Name</label>
              <input className="input" value={profile.store_name || ''} onChange={(e) => setProfile({ ...profile, store_name: e.target.value })} />
            </div>
            <div className="field">
              <label>Description</label>
              <textarea className="textarea" rows={3} value={profile.description || ''} onChange={(e) => setProfile({ ...profile, description: e.target.value })} />
            </div>
            <div className="grid grid-2">
              <div className="field">
                <label>Business Registration #</label>
                <input className="input" value={profile.business_reg_no || ''} onChange={(e) => setProfile({ ...profile, business_reg_no: e.target.value })} />
              </div>
              <div className="field">
                <label>Tax / NTN ID</label>
                <input className="input" value={profile.tax_id || ''} onChange={(e) => setProfile({ ...profile, tax_id: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-2">
              <div className="field">
                <label>Bank Account Title</label>
                <input className="input" value={profile.bank_account_title || ''} onChange={(e) => setProfile({ ...profile, bank_account_title: e.target.value })} />
              </div>
              <div className="field">
                <label>IBAN</label>
                <input className="input" value={profile.bank_iban || ''} onChange={(e) => setProfile({ ...profile, bank_iban: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label>Upload Verification Document (PDF / Image)</label>
              <input type="file" accept="image/*,.pdf" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
            </div>
            <button className="btn btn-primary" type="submit">
              <Upload size={15} /> Save & Submit for Verification
            </button>
          </form>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Approval Workflow History</h3>
            {profile.approval_history?.map((h) => (
              <div key={h.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <StatusBadge status={h.new_status} />
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-subtle)' }}>
                    {new Date(h.created_at).toLocaleString()}
                  </span>
                </div>
                <div style={{ fontSize: '0.86rem', marginTop: 4 }}>{h.note}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ship Modal */}
      <Modal open={Boolean(shipModalVo)} title={`Dispatch ${shipModalVo?.sub_order_number}`} onClose={() => setShipModalVo(null)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateOrderStatus(shipModalVo.id, 'shipped', shipForm);
          }}
        >
          <div className="field">
            <label>Carrier</label>
            <input className="input" required value={shipForm.carrier} onChange={(e) => setShipForm({ ...shipForm, carrier: e.target.value })} />
          </div>
          <div className="field">
            <label>Tracking Number</label>
            <input className="input" required placeholder="e.g. TCS-884120" value={shipForm.tracking_number} onChange={(e) => setShipForm({ ...shipForm, tracking_number: e.target.value })} />
          </div>
          <div className="field">
            <label>Dispatch Note</label>
            <input className="input" value={shipForm.note} onChange={(e) => setShipForm({ ...shipForm, note: e.target.value })} />
          </div>
          <button className="btn btn-success" type="submit">Confirm Shipment</button>
        </form>
      </Modal>

      {/* Add Product Modal */}
      <Modal open={newProdModal} title="Publish New Product & Variant" onClose={() => setNewProdModal(false)}>
        <form onSubmit={handleCreateProduct}>
          <div className="field">
            <label>Product Title *</label>
            <input className="input" required value={prodForm.title} onChange={(e) => setProdForm({ ...prodForm, title: e.target.value })} />
          </div>
          <div className="field">
            <label>Description *</label>
            <textarea className="textarea" rows={3} required value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} />
          </div>
          <div className="grid grid-2">
            <div className="field">
              <label>Category *</label>
              <select className="select" required value={prodForm.category_id} onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}>
                <option value="">Select Category</option>
                {taxonomies.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Brand</label>
              <select className="select" value={prodForm.brand_id} onChange={(e) => setProdForm({ ...prodForm, brand_id: e.target.value })}>
                <option value="">Select Brand</option>
                {taxonomies.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-2">
            <div className="field">
              <label>Variant SKU *</label>
              <input className="input" required value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} />
            </div>
            <div className="field">
              <label>Variant Name *</label>
              <input className="input" required value={prodForm.variant_name} onChange={(e) => setProdForm({ ...prodForm, variant_name: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-3">
            <div className="field">
              <label>Price ($) *</label>
              <input type="number" step="0.01" required className="input" value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })} />
            </div>
            <div className="field">
              <label>Stock Qty *</label>
              <input type="number" required className="input" value={prodForm.stock_quantity} onChange={(e) => setProdForm({ ...prodForm, stock_quantity: e.target.value })} />
            </div>
            <div className="field">
              <label>Low-Stock Alert</label>
              <input type="number" className="input" value={prodForm.low_stock_threshold} onChange={(e) => setProdForm({ ...prodForm, low_stock_threshold: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>Product Images (up to 6)</label>
            <input type="file" multiple accept="image/*" onChange={(e) => setProdForm({ ...prodForm, files: Array.from(e.target.files) })} />
          </div>
          <button className="btn btn-primary" type="submit">Publish Product</button>
        </form>
      </Modal>

      <OrderChatDrawer vendorOrder={chatOrder} onClose={() => setChatOrder(null)} />
    </div>
  );
}
