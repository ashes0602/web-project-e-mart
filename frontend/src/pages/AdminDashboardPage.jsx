import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle, DollarSign, Download, Shield, Store, Tag, Trash2, Users, Zap } from 'lucide-react';
import { apiFetch, downloadCsvReport } from '../api/client';
import { useToast } from '../context/ToastContext';
import KpiCard from '../components/common/KpiCard';
import StatusBadge from '../components/common/StatusBadge';
import { BarChart, SparklineAreaChart } from '../components/common/SimpleCharts';

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [taxonomies, setTaxonomies] = useState({ categories: [], brands: [], tags: [] });
  const [flashSales, setFlashSales] = useState([]);
  const [allVariants, setAllVariants] = useState([]);

  const [couponForm, setCouponForm] = useState({
    code: '',
    discount_type: 'percentage',
    discount_value: '10',
    min_order_amount: '50',
    expires_at: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });

  const [flashForm, setFlashForm] = useState({
    title: '',
    description: '',
    starts_at: new Date().toISOString().slice(0, 16),
    ends_at: new Date(Date.now() + 48 * 3600000).toISOString().slice(0, 16),
  });

  const [flashItemForm, setFlashItemForm] = useState({
    flash_sale_id: '',
    variant_id: '',
    flash_price: '',
    allocated_stock: '10',
  });

  const [newCategory, setNewCategory] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newTag, setNewTag] = useState('');

  async function loadAll() {
    try {
      const [ana, ven, prod, rev, disp, coup, pay, usr, aud, tax, fs, vars] = await Promise.all([
        apiFetch('/analytics/platform'),
        apiFetch('/vendors'),
        apiFetch('/products?includeAllStatuses=true&moderationStatus=all&limit=50'),
        apiFetch('/reviews/moderation'),
        apiFetch('/fulfillment/disputes'),
        apiFetch('/admin/coupons'),
        apiFetch('/finance/payouts/all'),
        apiFetch('/admin/users'),
        apiFetch('/analytics/audit-logs?limit=50'),
        apiFetch('/products/taxonomies'),
        apiFetch('/flash-sales/active'),
        apiFetch('/products/variants/list'),
      ]);
      setAnalytics(ana.data);
      setVendors(ven.data || []);
      setProducts(prod.items || []);
      setReviews(rev.data || []);
      setDisputes(disp.data || []);
      setCoupons(coup.data || []);
      setPayouts(pay.data || []);
      setUsers(usr.data || []);
      setAuditLogs(aud.data || []);
      setTaxonomies(tax.data || { categories: [], brands: [], tags: [] });
      setFlashSales(fs.data || []);
      setAllVariants(vars.data || []);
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

  async function handleVendorStatus(vendor, status) {
    const note = window.prompt(`Decision note for setting ${vendor.store_name} to ${status}:`, `Reviewed by Admin`);
    if (note === null) return;
    let commission_rate = vendor.commission_rate;
    if (status === 'approved') {
      const rateInput = window.prompt('Commission rate (%) for this vendor:', String(vendor.commission_rate || 10));
      if (rateInput !== null && rateInput !== '') commission_rate = Number(rateInput);
    }
    try {
      await apiFetch(`/vendors/${vendor.id}/status`, {
        method: 'PATCH',
        body: { status, note, commission_rate },
      });
      showToast(`Vendor updated to ${status}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleModerateProduct(productId, moderation_status) {
    try {
      await apiFetch(`/products/${productId}/moderate`, {
        method: 'PATCH',
        body: { moderation_status, note: `Moderated by admin` },
      });
      showToast(`Product ${moderation_status}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleModerateReview(reviewId, moderation_status) {
    try {
      await apiFetch(`/reviews/${reviewId}/moderate`, {
        method: 'PATCH',
        body: { moderation_status },
      });
      showToast(`Review ${moderation_status}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleResolveDispute(disputeId, status) {
    const resolution_note = window.prompt('Resolution notes:', 'Resolved after reviewing evidence');
    try {
      await apiFetch(`/fulfillment/disputes/${disputeId}/resolve`, {
        method: 'PATCH',
        body: { status, resolution_note },
      });
      showToast('Dispute resolved', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleCreateCoupon(e) {
    e.preventDefault();
    try {
      await apiFetch('/admin/coupons', { method: 'POST', body: couponForm });
      showToast('Coupon created!', 'success');
      setCouponForm({ ...couponForm, code: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleCreateFlashSale(e) {
    e.preventDefault();
    try {
      await apiFetch('/flash-sales', { method: 'POST', body: flashForm });
      showToast('Scheduled flash sale created!', 'success');
      setFlashForm({ ...flashForm, title: '', description: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAddFlashItem(e) {
    e.preventDefault();
    try {
      await apiFetch(`/flash-sales/${flashItemForm.flash_sale_id}/items`, {
        method: 'POST',
        body: {
          variant_id: Number(flashItemForm.variant_id),
          flash_price: Number(flashItemForm.flash_price),
          allocated_stock: Number(flashItemForm.allocated_stock),
        },
      });
      showToast('Variant added to flash sale!', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handlePayout(id, status) {
    try {
      await apiFetch(`/finance/payouts/${id}`, { method: 'PATCH', body: { status } });
      showToast(`Payout marked ${status}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="container page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0 }}>Admin Governance & Analytics</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)' }}>
            Vendor approvals, product & review moderation, disputes, taxonomies, flash sales, payouts & reports.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadCsvReport('/analytics/reports/sales-commission?format=csv', 'marketsphere-sales-commission.csv')
            }
          >
            <Download size={14} /> Sales & Commission Report
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadCsvReport('/analytics/reports/fulfilment-returns?format=csv', 'marketsphere-fulfilment-returns.csv')
            }
          >
            <Download size={14} /> Fulfilment & Returns Report
          </button>
        </div>
      </div>

      <div className="tabs">
        {[
          { id: 'analytics', label: 'Analytics & KPIs' },
          { id: 'vendors', label: `Vendor Approvals (${vendors.length})` },
          { id: 'moderation', label: 'Product & Review Moderation' },
          { id: 'taxonomies', label: 'Categories, Brands & Tags' },
          { id: 'disputes', label: `Disputes (${disputes.length})` },
          { id: 'promos', label: 'Coupons, Flash Sales & Payouts' },
          { id: 'audit', label: 'Users & Audit Trail' },
        ].map((t) => (
          <button key={t.id} className={`tab-btn ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'analytics' && analytics && (
        <>
          <div className="grid grid-4" style={{ marginBottom: 24 }}>
            <KpiCard title="Total GMV" value={`$${Number(analytics.kpis.gmv).toFixed(2)}`} icon={DollarSign} />
            <KpiCard title="Platform Commission" value={`$${Number(analytics.kpis.platform_commission).toFixed(2)}`} icon={CheckCircle} accent="#059669" />
            <KpiCard title="Approved Vendors" value={analytics.kpis.approved_vendors} subtitle={`${analytics.kpis.pending_vendors} awaiting review`} icon={Store} accent="#f59e0b" />
            <KpiCard title="Open Disputes" value={analytics.kpis.open_disputes} subtitle={`${analytics.kpis.total_buyers} buyers`} icon={AlertCircle} accent="#dc2626" />
          </div>

          <div className="grid grid-2" style={{ marginBottom: 24 }}>
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 12 }}>Platform GMV Trend ($)</h3>
              <SparklineAreaChart data={analytics.salesSeries} labelKey="day_label" valueKey="gmv" />
            </div>
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 12 }}>Top Vendors by Revenue</h3>
              <BarChart data={analytics.topVendors} labelKey="store_name" valueKey="revenue" color="#059669" />
            </div>
          </div>

          <div className="grid grid-2">
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 12 }}>Top Products (Revenue)</h3>
              <BarChart data={analytics.topProducts} labelKey="title" valueKey="revenue" color="#2563eb" />
            </div>
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 12 }}>Top Customers</h3>
              <BarChart data={analytics.topCustomers} labelKey="full_name" valueKey="total_spent" color="#7c3aed" />
            </div>
          </div>
        </>
      )}

      {tab === 'vendors' && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Store</th>
                  <th>Owner & Reg #</th>
                  <th>Commission</th>
                  <th>Status</th>
                  <th>Decision</th>
                </tr>
              </thead>
              <tbody>
                {vendors.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <strong>{v.store_name}</strong>
                      {v.verification_doc_url && (
                        <div>
                          <a href={v.verification_doc_url} target="_blank" rel="noreferrer" style={{ fontSize: '0.78rem', color: 'var(--primary)' }}>
                            View Verification Doc
                          </a>
                        </div>
                      )}
                    </td>
                    <td style={{ fontSize: '0.83rem' }}>
                      {v.owner_name} ({v.owner_email})
                      <div style={{ color: 'var(--ink-subtle)' }}>Reg: {v.business_reg_no || 'N/A'} • Tax: {v.tax_id || 'N/A'}</div>
                    </td>
                    <td>{v.commission_rate}%</td>
                    <td><StatusBadge status={v.status} /></td>
                    <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button className="btn btn-success btn-sm" onClick={() => handleVendorStatus(v, 'approved')}>
                        Approve
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleVendorStatus(v, 'under_review')}>
                        Review
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleVendorStatus(v, 'rejected')}>
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'moderation' && (
        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Product Moderation</h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.title}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ink-subtle)' }}>{p.vendor_name}</div>
                      </td>
                      <td><StatusBadge status={p.moderation_status} /></td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-success btn-sm" onClick={() => handleModerateProduct(p.id, 'approved')}>Approve</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleModerateProduct(p.id, 'rejected')}>Reject</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Review Moderation</h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Review</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.product_title}</strong> ({r.rating}★)
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{r.comment}</div>
                      </td>
                      <td><StatusBadge status={r.moderation_status} /></td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-success btn-sm" onClick={() => handleModerateReview(r.id, 'published')}>Publish</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleModerateReview(r.id, 'hidden')}>Hide</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'taxonomies' && (
        <div className="grid grid-3" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Categories ({taxonomies.categories.length})</h3>
            <form
              style={{ display: 'flex', gap: 8, marginBottom: 14 }}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newCategory.trim()) return;
                try {
                  await apiFetch('/admin/categories', { method: 'POST', body: { name: newCategory } });
                  setNewCategory('');
                  showToast('Category added!', 'success');
                  loadAll();
                } catch (err) {
                  showToast(err.message, 'error');
                }
              }}
            >
              <input className="input" placeholder="New category..." value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
              <button className="btn btn-primary btn-sm" type="submit">Add</button>
            </form>
            {taxonomies.categories.map((c) => (
              <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span>{c.name}</span>
                <button
                  className="icon-btn"
                  style={{ width: 30, height: 30 }}
                  onClick={async () => {
                    try {
                      await apiFetch(`/admin/categories/${c.id}`, { method: 'DELETE' });
                      loadAll();
                    } catch (err) {
                      showToast(err.message, 'error');
                    }
                  }}
                >
                  <Trash2 size={14} color="#dc2626" />
                </button>
              </div>
            ))}
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Brands ({taxonomies.brands.length})</h3>
            <form
              style={{ display: 'flex', gap: 8, marginBottom: 14 }}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newBrand.trim()) return;
                try {
                  await apiFetch('/admin/brands', { method: 'POST', body: { name: newBrand } });
                  setNewBrand('');
                  showToast('Brand added!', 'success');
                  loadAll();
                } catch (err) {
                  showToast(err.message, 'error');
                }
              }}
            >
              <input className="input" placeholder="New brand..." value={newBrand} onChange={(e) => setNewBrand(e.target.value)} />
              <button className="btn btn-primary btn-sm" type="submit">Add</button>
            </form>
            {taxonomies.brands.map((b) => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span>{b.name}</span>
                <button
                  className="icon-btn"
                  style={{ width: 30, height: 30 }}
                  onClick={async () => {
                    await apiFetch(`/admin/brands/${b.id}`, { method: 'DELETE' });
                    loadAll();
                  }}
                >
                  <Trash2 size={14} color="#dc2626" />
                </button>
              </div>
            ))}
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>
              <Tag size={15} style={{ verticalAlign: 'middle' }} /> Tags ({taxonomies.tags.length})
            </h3>
            <form
              style={{ display: 'flex', gap: 8, marginBottom: 14 }}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newTag.trim()) return;
                try {
                  await apiFetch('/admin/tags', { method: 'POST', body: { name: newTag } });
                  setNewTag('');
                  showToast('Tag added!', 'success');
                  loadAll();
                } catch (err) {
                  showToast(err.message, 'error');
                }
              }}
            >
              <input className="input" placeholder="New tag..." value={newTag} onChange={(e) => setNewTag(e.target.value)} />
              <button className="btn btn-primary btn-sm" type="submit">Add</button>
            </form>
            {taxonomies.tags.map((t) => (
              <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span>#{t.name}</span>
                <button
                  className="icon-btn"
                  style={{ width: 30, height: 30 }}
                  onClick={async () => {
                    await apiFetch(`/admin/tags/${t.id}`, { method: 'DELETE' });
                    loadAll();
                  }}
                >
                  <Trash2 size={14} color="#dc2626" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'disputes' && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Dispute</th>
                  <th>Sub-Order</th>
                  <th>Category & Description</th>
                  <th>Status</th>
                  <th>Admin Resolution</th>
                </tr>
              </thead>
              <tbody>
                {disputes.map((d) => (
                  <tr key={d.id}>
                    <td>#{d.id} ({d.raised_by_name})</td>
                    <td><strong>{d.sub_order_number}</strong></td>
                    <td>
                      <strong>{d.category}</strong>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{d.description}</div>
                    </td>
                    <td><StatusBadge status={d.status} /></td>
                    <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button className="btn btn-success btn-sm" onClick={() => handleResolveDispute(d.id, 'resolved_buyer_favor')}>
                        Buyer Favor (Refund)
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleResolveDispute(d.id, 'resolved_vendor_favor')}>
                        Vendor Favor
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'promos' && (
        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Create Coupon / Promo Code</h3>
            <form onSubmit={handleCreateCoupon}>
              <div className="grid grid-2">
                <div className="field">
                  <label>Code *</label>
                  <input className="input" required placeholder="SUMMER25" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} />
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
                  <input type="number" className="input" required value={couponForm.discount_value} onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })} />
                </div>
                <div className="field">
                  <label>Min Order ($)</label>
                  <input type="number" className="input" value={couponForm.min_order_amount} onChange={(e) => setCouponForm({ ...couponForm, min_order_amount: e.target.value })} />
                </div>
                <div className="field">
                  <label>Expires *</label>
                  <input type="date" className="input" required value={couponForm.expires_at} onChange={(e) => setCouponForm({ ...couponForm, expires_at: e.target.value })} />
                </div>
              </div>
              <button className="btn btn-primary btn-sm" type="submit">Create Coupon</button>
            </form>

            <div style={{ marginTop: 18 }}>
              <strong>All Coupons</strong>
              {coupons.map((c) => (
                <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '0.84rem' }}>
                  <span>
                    <code>{c.code}</code> — {c.discount_value}{c.discount_type === 'percentage' ? '%' : '$'} off (Used: {c.used_count})
                  </span>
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 12 }}>
                <Zap size={16} color="#d97706" style={{ verticalAlign: 'middle' }} /> Schedule Flash Sale
              </h3>
              <form onSubmit={handleCreateFlashSale} style={{ marginBottom: 16 }}>
                <div className="field">
                  <label>Event Title *</label>
                  <input className="input" required value={flashForm.title} onChange={(e) => setFlashForm({ ...flashForm, title: e.target.value })} />
                </div>
                <div className="grid grid-2">
                  <div className="field">
                    <label>Starts At *</label>
                    <input type="datetime-local" className="input" required value={flashForm.starts_at} onChange={(e) => setFlashForm({ ...flashForm, starts_at: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Ends At *</label>
                    <input type="datetime-local" className="input" required value={flashForm.ends_at} onChange={(e) => setFlashForm({ ...flashForm, ends_at: e.target.value })} />
                  </div>
                </div>
                <button className="btn btn-accent btn-sm" type="submit">Schedule Flash Sale</button>
              </form>

              {flashSales.length > 0 && (
                <form onSubmit={handleAddFlashItem} style={{ paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: 8 }}>Add Variant to Flash Sale</strong>
                  <div className="field">
                    <select className="select" required value={flashItemForm.flash_sale_id} onChange={(e) => setFlashItemForm({ ...flashItemForm, flash_sale_id: e.target.value })}>
                      <option value="">Select Flash Sale</option>
                      {flashSales.map((fs) => <option key={fs.id} value={fs.id}>{fs.title}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <select className="select" required value={flashItemForm.variant_id} onChange={(e) => setFlashItemForm({ ...flashItemForm, variant_id: e.target.value })}>
                      <option value="">Select Variant</option>
                      {allVariants.map((v) => (
                        <option key={v.id} value={v.id}>{v.product_title} — {v.variant_name} (${v.price})</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-2">
                    <div className="field">
                      <label>Flash Price ($)</label>
                      <input type="number" step="0.01" required className="input" value={flashItemForm.flash_price} onChange={(e) => setFlashItemForm({ ...flashItemForm, flash_price: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Allocated Stock</label>
                      <input type="number" min="1" required className="input" value={flashItemForm.allocated_stock} onChange={(e) => setFlashItemForm({ ...flashItemForm, allocated_stock: e.target.value })} />
                    </div>
                  </div>
                  <button className="btn btn-primary btn-sm" type="submit">Attach Flash Deal</button>
                </form>
              )}
            </div>

            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 12 }}>Vendor Payout Requests</h3>
              {payouts.length === 0 ? (
                <div style={{ color: 'var(--ink-subtle)', fontSize: '0.85rem' }}>No withdrawal requests yet.</div>
              ) : (
                payouts.map((p) => (
                  <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <strong>{p.store_name}</strong> — ${Math.abs(Number(p.amount)).toFixed(2)}
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-subtle)' }}>{p.payout_reference}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <StatusBadge status={p.status} />
                      {p.status === 'requested' && (
                        <button className="btn btn-success btn-sm" onClick={() => handlePayout(p.id, 'paid')}>
                          Mark Paid
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>
              <Users size={16} style={{ verticalAlign: 'middle' }} /> Registered Users
            </h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Active</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.full_name}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ink-subtle)' }}>{u.email}</div>
                      </td>
                      <td><StatusBadge status={u.role} /></td>
                      <td>{u.is_active ? 'Yes' : 'Disabled'}</td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={async () => {
                            try {
                              await apiFetch(`/admin/users/${u.id}/toggle`, { method: 'PATCH' });
                              loadAll();
                            } catch (err) {
                              showToast(err.message, 'error');
                            }
                          }}
                        >
                          Toggle
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>
              <Shield size={16} style={{ verticalAlign: 'middle' }} /> Audit Trail
            </h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Entity</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td><code>{l.action}</code></td>
                      <td>{l.actor_name || 'System'}</td>
                      <td>{l.entity_type} #{l.entity_id}</td>
                      <td style={{ fontSize: '0.76rem' }}>{new Date(l.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
