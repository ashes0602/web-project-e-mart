import { useEffect, useState } from 'react';
import { AlertTriangle, DollarSign, Download, Edit3, MessageSquare, Package, Plus, ShoppingBag, Trash2, Truck, Upload, Zap } from 'lucide-react';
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
  const [flashSales, setFlashSales] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [myVariants, setMyVariants] = useState([]);

  const [chatOrder, setChatOrder] = useState(null);
  const [shipModalVo, setShipModalVo] = useState(null);
  const [shipForm, setShipForm] = useState({ carrier: 'TCS Express', tracking_number: '', note: '' });
  const [payoutAmount, setPayoutAmount] = useState('');
  const [docFile, setDocFile] = useState(null);

  // Dynamic Variant Stock/Price Editor Modal
  const [editProduct, setEditProduct] = useState(null);
  const [newVariantForm, setNewVariantForm] = useState({ sku: '', variant_name: '', price: '', stock_quantity: '10', low_stock_threshold: '5', attrKey: 'Color', attrVal: '' });
  const [variantEdits, setVariantEdits] = useState({});

  // Multi-variant Add Product Modal
  const [newProdModal, setNewProdModal] = useState(false);
  const [prodForm, setProdForm] = useState({
    title: '',
    description: '',
    category_id: '',
    brand_id: '',
    tag_ids: [],
    files: [],
    variants: [
      { sku: '', variant_name: 'Standard', price: '', stock_quantity: '20', low_stock_threshold: '5', attrKey: 'Color', attrVal: '' },
    ],
  });

  // Vendor Flash Sale & Coupon forms
  const [flashEnroll, setFlashEnroll] = useState({ flash_sale_id: '', variant_id: '', flash_price: '', allocated_stock: '5' });
  const [couponForm, setCouponForm] = useState({
    code: '',
    discount_type: 'percentage',
    discount_value: '10',
    min_order_amount: '50',
    expires_at: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });

  async function loadAll() {
    try {
      const [prof, ana, ord, prod, tax, led, ret, fs, coup, vars] = await Promise.all([
        apiFetch('/vendors/me/profile'),
        apiFetch('/analytics/vendor'),
        apiFetch('/fulfillment/vendor-orders'),
        apiFetch('/products/vendor/mine?limit=50'),
        apiFetch('/products/taxonomies'),
        apiFetch('/finance/ledger'),
        apiFetch('/fulfillment/returns'),
        apiFetch('/flash-sales/active'),
        apiFetch('/admin/coupons'),
        apiFetch('/products/variants/list'),
      ]);
      setProfile(prof.data);
      setAnalytics(ana.data);
      setOrders(ord.data || []);
      setProducts(prod.items || []);
      setTaxonomies(tax.data);
      setLedger(led.data);
      setReturns(ret.data || []);
      setFlashSales(fs.data || []);
      setCoupons(coup.data || []);
      setMyVariants(vars.data || []);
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
      fd.append('tag_ids', JSON.stringify(prodForm.tag_ids));
      fd.append(
        'variants',
        JSON.stringify(
          prodForm.variants.map((v) => ({
            sku: v.sku,
            variant_name: v.variant_name,
            price: Number(v.price),
            stock_quantity: Number(v.stock_quantity),
            low_stock_threshold: Number(v.low_stock_threshold),
            attributes: v.attrVal ? { [v.attrKey || 'Option']: v.attrVal } : {},
          }))
        )
      );
      for (const f of prodForm.files) fd.append('images', f);

      await apiFetch('/products', { method: 'POST', body: fd });
      showToast('Product and variants published to catalog!', 'success');
      setNewProdModal(false);
      setProdForm({
        title: '',
        description: '',
        category_id: '',
        brand_id: '',
        tag_ids: [],
        files: [],
        variants: [
          { sku: '', variant_name: 'Standard', price: '', stock_quantity: '20', low_stock_threshold: '5', attrKey: 'Color', attrVal: '' },
        ],
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleSaveVariantEdit(variantId) {
    const draft = variantEdits[variantId];
    if (!draft) return;
    try {
      await apiFetch(`/products/variants/${variantId}`, {
        method: 'PATCH',
        body: {
          price: Number(draft.price),
          stock_quantity: Number(draft.stock_quantity),
          low_stock_threshold: Number(draft.low_stock_threshold),
        },
      });
      showToast('Variant price & inventory updated!', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAddVariantToExisting(e) {
    e.preventDefault();
    try {
      await apiFetch(`/products/${editProduct.id}/variants`, {
        method: 'POST',
        body: {
          sku: newVariantForm.sku,
          variant_name: newVariantForm.variant_name,
          price: Number(newVariantForm.price),
          stock_quantity: Number(newVariantForm.stock_quantity),
          low_stock_threshold: Number(newVariantForm.low_stock_threshold),
          attributes: newVariantForm.attrVal ? { [newVariantForm.attrKey || 'Option']: newVariantForm.attrVal } : {},
        },
      });
      showToast('New SKU variant added!', 'success');
      setNewVariantForm({ sku: '', variant_name: '', price: '', stock_quantity: '10', low_stock_threshold: '5', attrKey: 'Color', attrVal: '' });
      setEditProduct(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleToggleProductActive(p) {
    try {
      await apiFetch(`/products/${p.id}`, {
        method: 'PUT',
        body: { is_active: !p.is_active },
      });
      showToast(`Product ${!p.is_active ? 'activated' : 'paused'}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleEnrollFlashSale(e) {
    e.preventDefault();
    try {
      await apiFetch(`/flash-sales/${flashEnroll.flash_sale_id}/items`, {
        method: 'POST',
        body: {
          variant_id: Number(flashEnroll.variant_id),
          flash_price: Number(flashEnroll.flash_price),
          allocated_stock: Number(flashEnroll.allocated_stock),
        },
      });
      showToast('Variant enrolled in active Flash Sale!', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleCreateCoupon(e) {
    e.preventDefault();
    try {
      await apiFetch('/admin/coupons', { method: 'POST', body: couponForm });
      showToast('Vendor coupon created!', 'success');
      setCouponForm({ ...couponForm, code: '' });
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
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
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
          { id: 'products', label: `Catalog & Variants (${products.length})` },
          { id: 'promos', label: 'Flash Sales & Coupons' },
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {products.map((p) => (
            <div key={p.id} className="card">
              <div className="card-header" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
                <div>
                  <strong style={{ fontSize: '1.05rem' }}>{p.title}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)' }}>
                    {p.category_name} {p.brand_name ? `• ${p.brand_name}` : ''} • Sold: {p.total_sold}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <StatusBadge status={p.moderation_status} />
                  <StatusBadge status={p.is_active ? 'approved' : 'suspended'} />
                  <button className="btn btn-secondary btn-sm" onClick={() => handleToggleProductActive(p)}>
                    {p.is_active ? 'Pause Listing' : 'Activate'}
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const edits = {};
                      (p.variants || []).forEach((v) => {
                        edits[v.id] = {
                          price: v.price,
                          stock_quantity: v.stock_quantity,
                          low_stock_threshold: v.low_stock_threshold,
                        };
                      });
                      setVariantEdits((prev) => ({ ...prev, ...edits }));
                      setEditProduct(p);
                    }}
                  >
                    <Edit3 size={13} /> Manage Variants
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Variant</th>
                      <th>Price ($)</th>
                      <th>Stock</th>
                      <th>Reserved</th>
                      <th>Low Alert</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(p.variants || []).map((v) => (
                      <tr key={v.id}>
                        <td><code>{v.sku}</code></td>
                        <td>{v.variant_name}</td>
                        <td>${Number(v.price).toFixed(2)}</td>
                        <td>{v.stock_quantity}</td>
                        <td>{v.reserved_quantity}</td>
                        <td>{v.low_stock_threshold}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'promos' && (
        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>
              <Zap size={16} color="#d97706" style={{ verticalAlign: 'middle' }} /> Join Active Flash Sale
            </h3>
            {flashSales.length === 0 ? (
              <div style={{ color: 'var(--ink-subtle)', fontSize: '0.88rem' }}>No active scheduled flash sales right now.</div>
            ) : (
              <form onSubmit={handleEnrollFlashSale}>
                <div className="field">
                  <label>Select Flash Sale *</label>
                  <select className="select" required value={flashEnroll.flash_sale_id} onChange={(e) => setFlashEnroll({ ...flashEnroll, flash_sale_id: e.target.value })}>
                    <option value="">Choose flash sale</option>
                    {flashSales.map((fs) => <option key={fs.id} value={fs.id}>{fs.title}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Select Your Product Variant *</label>
                  <select className="select" required value={flashEnroll.variant_id} onChange={(e) => setFlashEnroll({ ...flashEnroll, variant_id: e.target.value })}>
                    <option value="">Choose variant</option>
                    {myVariants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.product_title} — {v.variant_name} (${Number(v.price).toFixed(2)}, {v.available_stock} avail)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-2">
                  <div className="field">
                    <label>Flash Price ($) *</label>
                    <input type="number" step="0.01" required className="input" value={flashEnroll.flash_price} onChange={(e) => setFlashEnroll({ ...flashEnroll, flash_price: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Allocated Flash Stock *</label>
                    <input type="number" min="1" required className="input" value={flashEnroll.allocated_stock} onChange={(e) => setFlashEnroll({ ...flashEnroll, allocated_stock: e.target.value })} />
                  </div>
                </div>
                <button className="btn btn-accent btn-sm" type="submit">Enroll Variant in Flash Sale</button>
              </form>
            )}
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Store Promo Codes</h3>
            <form onSubmit={handleCreateCoupon} style={{ marginBottom: 16 }}>
              <div className="grid grid-2">
                <div className="field">
                  <label>Code *</label>
                  <input className="input" required placeholder="STORE15" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} />
                </div>
                <div className="field">
                  <label>Type</label>
                  <select className="select" value={couponForm.discount_type} onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value })}>
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed ($)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-3">
                <div className="field">
                  <label>Value *</label>
                  <input type="number" required className="input" value={couponForm.discount_value} onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })} />
                </div>
                <div className="field">
                  <label>Min Order</label>
                  <input type="number" className="input" value={couponForm.min_order_amount} onChange={(e) => setCouponForm({ ...couponForm, min_order_amount: e.target.value })} />
                </div>
                <div className="field">
                  <label>Expires *</label>
                  <input type="date" required className="input" value={couponForm.expires_at} onChange={(e) => setCouponForm({ ...couponForm, expires_at: e.target.value })} />
                </div>
              </div>
              <button className="btn btn-primary btn-sm" type="submit">Create Store Coupon</button>
            </form>

            {coupons.map((c) => (
              <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '0.84rem' }}>
                <span><code>{c.code}</code> — {c.discount_value}{c.discount_type === 'percentage' ? '%' : '$'} off (Used: {c.used_count})</span>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    await apiFetch(`/admin/coupons/${c.id}/toggle`, { method: 'PATCH' });
                    loadAll();
                  }}
                >
                  {c.is_active ? 'Active' : 'Disabled'}
                </button>
              </div>
            ))}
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
        <div className="split-layout-rev">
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

      {/* Manage Variants & Inventory Modal */}
      <Modal open={Boolean(editProduct)} title={`Variants & Inventory — ${editProduct?.title}`} onClose={() => setEditProduct(null)}>
        {editProduct && (
          <div>
            {(editProduct.variants || []).map((v) => {
              const draft = variantEdits[v.id] || v;
              return (
                <div key={v.id} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 8, marginBottom: 10 }}>
                  <div style={{ fontWeight: 700, marginBottom: 8 }}>{v.variant_name} (<code>{v.sku}</code>)</div>
                  <div className="grid grid-3" style={{ gap: 8 }}>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        className="input"
                        value={draft.price}
                        onChange={(e) =>
                          setVariantEdits((prev) => ({ ...prev, [v.id]: { ...draft, price: e.target.value } }))
                        }
                      />
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Stock Qty</label>
                      <input
                        type="number"
                        className="input"
                        value={draft.stock_quantity}
                        onChange={(e) =>
                          setVariantEdits((prev) => ({ ...prev, [v.id]: { ...draft, stock_quantity: e.target.value } }))
                        }
                      />
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Alert At</label>
                      <input
                        type="number"
                        className="input"
                        value={draft.low_stock_threshold}
                        onChange={(e) =>
                          setVariantEdits((prev) => ({ ...prev, [v.id]: { ...draft, low_stock_threshold: e.target.value } }))
                        }
                      />
                    </div>
                  </div>
                  <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={() => handleSaveVariantEdit(v.id)}>
                    Save Changes
                  </button>
                </div>
              );
            })}

            <form onSubmit={handleAddVariantToExisting} style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
              <h4 style={{ margin: '0 0 10px' }}>+ Add Another SKU Variant</h4>
              <div className="grid grid-2">
                <div className="field">
                  <label>SKU *</label>
                  <input className="input" required value={newVariantForm.sku} onChange={(e) => setNewVariantForm({ ...newVariantForm, sku: e.target.value })} />
                </div>
                <div className="field">
                  <label>Variant Name *</label>
                  <input className="input" required placeholder="e.g. Midnight Blue / XL" value={newVariantForm.variant_name} onChange={(e) => setNewVariantForm({ ...newVariantForm, variant_name: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-3">
                <div className="field">
                  <label>Price ($) *</label>
                  <input type="number" step="0.01" required className="input" value={newVariantForm.price} onChange={(e) => setNewVariantForm({ ...newVariantForm, price: e.target.value })} />
                </div>
                <div className="field">
                  <label>Stock *</label>
                  <input type="number" required className="input" value={newVariantForm.stock_quantity} onChange={(e) => setNewVariantForm({ ...newVariantForm, stock_quantity: e.target.value })} />
                </div>
                <div className="field">
                  <label>Low Alert</label>
                  <input type="number" className="input" value={newVariantForm.low_stock_threshold} onChange={(e) => setNewVariantForm({ ...newVariantForm, low_stock_threshold: e.target.value })} />
                </div>
              </div>
              <button className="btn btn-success btn-sm" type="submit">Add Variant</button>
            </form>
          </div>
        )}
      </Modal>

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

      {/* Multi-Variant Add Product Modal */}
      <Modal open={newProdModal} title="Publish New Product & Variants" onClose={() => setNewProdModal(false)}>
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

          {taxonomies.tags.length > 0 && (
            <div className="field">
              <label>Tags</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {taxonomies.tags.map((t) => {
                  const active = prodForm.tag_ids.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() =>
                        setProdForm((prev) => ({
                          ...prev,
                          tag_ids: active ? prev.tag_ids.filter((id) => id !== t.id) : [...prev.tag_ids, t.id],
                        }))
                      }
                    >
                      #{t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong style={{ fontSize: '0.88rem' }}>Product Variants ({prodForm.variants.length})</strong>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setProdForm((prev) => ({
                    ...prev,
                    variants: [
                      ...prev.variants,
                      { sku: '', variant_name: '', price: '', stock_quantity: '10', low_stock_threshold: '5', attrKey: 'Size', attrVal: '' },
                    ],
                  }))
                }
              >
                + Add Variant
              </button>
            </div>
            {prodForm.variants.map((v, idx) => (
              <div key={idx} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 8, marginBottom: 8 }}>
                <div className="grid grid-2" style={{ gap: 8 }}>
                  <div className="field" style={{ marginBottom: 6 }}>
                    <label>SKU *</label>
                    <input
                      className="input"
                      required
                      value={v.sku}
                      onChange={(e) => {
                        const next = [...prodForm.variants];
                        next[idx] = { ...v, sku: e.target.value };
                        setProdForm({ ...prodForm, variants: next });
                      }}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 6 }}>
                    <label>Variant Name *</label>
                    <input
                      className="input"
                      required
                      value={v.variant_name}
                      onChange={(e) => {
                        const next = [...prodForm.variants];
                        next[idx] = { ...v, variant_name: e.target.value };
                        setProdForm({ ...prodForm, variants: next });
                      }}
                    />
                  </div>
                </div>
                <div className="grid grid-3" style={{ gap: 8 }}>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Price ($) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      className="input"
                      value={v.price}
                      onChange={(e) => {
                        const next = [...prodForm.variants];
                        next[idx] = { ...v, price: e.target.value };
                        setProdForm({ ...prodForm, variants: next });
                      }}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Stock *</label>
                    <input
                      type="number"
                      required
                      className="input"
                      value={v.stock_quantity}
                      onChange={(e) => {
                        const next = [...prodForm.variants];
                        next[idx] = { ...v, stock_quantity: e.target.value };
                        setProdForm({ ...prodForm, variants: next });
                      }}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Alert At</label>
                    <input
                      type="number"
                      className="input"
                      value={v.low_stock_threshold}
                      onChange={(e) => {
                        const next = [...prodForm.variants];
                        next[idx] = { ...v, low_stock_threshold: e.target.value };
                        setProdForm({ ...prodForm, variants: next });
                      }}
                    />
                  </div>
                </div>
                {prodForm.variants.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    style={{ marginTop: 8 }}
                    onClick={() =>
                      setProdForm((prev) => ({
                        ...prev,
                        variants: prev.variants.filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    <Trash2 size={12} /> Remove
                  </button>
                )}
              </div>
            ))}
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
