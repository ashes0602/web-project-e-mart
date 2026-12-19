import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, FileText, MessageSquare, RotateCcw, Truck, XCircle } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import OrderChatDrawer from '../components/chat/OrderChatDrawer';

export default function OrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatOrder, setChatOrder] = useState(null);
  const [returnModalVo, setReturnModalVo] = useState(null);
  const [returnForm, setReturnForm] = useState({ request_type: 'refund', reason: '', description: '', files: [] });
  const [disputeModalVo, setDisputeModalVo] = useState(null);
  const [disputeForm, setDisputeForm] = useState({ category: 'Item Defect / Not as Described', description: '' });

  async function loadOrders() {
    setLoading(true);
    try {
      const res = await apiFetch('/orders/my');
      setOrders(res.data || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
    const onLive = () => loadOrders();
    window.addEventListener('marketsphere:live-update', onLive);
    return () => window.removeEventListener('marketsphere:live-update', onLive);
  }, []);

  async function handleCancel(vo) {
    const reason = window.prompt(`Reason for cancelling ${vo.sub_order_number}:`, 'Changed mind before dispatch');
    if (!reason) return;
    try {
      await apiFetch(`/orders/${vo.id}/cancel`, { method: 'POST', body: { reason } });
      showToast('Sub-order cancelled and stock restored.', 'success');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function submitReturn(e) {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('vendor_order_id', returnModalVo.id);
      fd.append('request_type', returnForm.request_type);
      fd.append('reason', returnForm.reason);
      fd.append('description', returnForm.description);
      for (const f of returnForm.files) fd.append('evidence', f);

      await apiFetch('/fulfillment/returns', { method: 'POST', body: fd });
      showToast('Return/replacement request submitted!', 'success');
      setReturnModalVo(null);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function submitDispute(e) {
    e.preventDefault();
    try {
      await apiFetch('/fulfillment/disputes', {
        method: 'POST',
        body: {
          vendor_order_id: disputeModalVo.id,
          return_request_id: disputeModalVo.return_request?.id || null,
          category: disputeForm.category,
          description: disputeForm.description,
        },
      });
      showToast('Dispute escalated to Admin resolution team.', 'success');
      setDisputeModalVo(null);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="container page">
      <h1 style={{ marginBottom: 20 }}>My Orders & Fulfilment History</h1>
      {loading ? (
        <div className="card" style={{ padding: 48, textAlign: 'center' }}>Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: 'center' }}>
          <h3>No orders placed yet</h3>
          <Link to="/catalog" className="btn btn-primary">Start Shopping</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {orders.map((order) => (
            <div key={order.id} className="card">
              <div className="card-header" style={{ flexWrap: 'wrap', borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
                <div>
                  <strong style={{ fontSize: '1.08rem' }}>Order {order.order_number}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)' }}>
                    Placed {new Date(order.created_at).toLocaleString()} • Payment: {order.payment_method.toUpperCase()} ({order.payment_status}) • Ref: {order.payment_reference}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <strong style={{ fontSize: '1.1rem' }}>${Number(order.total_amount).toFixed(2)}</strong>
                  <Link to={`/invoices/${order.id}`} className="btn btn-secondary btn-sm">
                    <FileText size={14} /> Invoice
                  </Link>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {order.vendor_orders.map((vo) => {
                  const canCancel = ['placed', 'confirmed'].includes(vo.status);
                  const canReturn = vo.status === 'delivered' && !vo.return_request;
                  return (
                    <div
                      key={vo.id}
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        padding: 14,
                        background: 'var(--bg)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                        <div>
                          <span style={{ fontWeight: 700 }}>{vo.sub_order_number}</span>{' '}
                          <span style={{ color: 'var(--ink-muted)', fontSize: '0.86rem' }}>
                            • Seller: <Link to={`/vendors/${vo.vendor_slug}`} style={{ color: 'var(--primary)', fontWeight: 600 }}>{vo.store_name}</Link>
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <StatusBadge status={vo.status} />
                          <button className="btn btn-secondary btn-sm" onClick={() => setChatOrder(vo)}>
                            <MessageSquare size={14} /> Live Chat
                          </button>
                          {canCancel && (
                            <button className="btn btn-danger btn-sm" onClick={() => handleCancel(vo)}>
                              <XCircle size={14} /> Cancel
                            </button>
                          )}
                          {canReturn && (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setReturnForm({ request_type: 'refund', reason: '', description: '', files: [] });
                                setReturnModalVo(vo);
                              }}
                            >
                              <RotateCcw size={14} /> Return / Replace
                            </button>
                          )}
                          {!vo.dispute && ['delivered', 'return_requested', 'shipped'].includes(vo.status) && (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => setDisputeModalVo(vo)}
                            >
                              <AlertTriangle size={14} /> Dispute
                            </button>
                          )}
                        </div>
                      </div>

                      {vo.items?.map((item) => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', padding: '4px 0' }}>
                          <span>
                            {item.product_title} ({item.variant_name}, SKU: {item.sku}) × {item.quantity}
                          </span>
                          <strong>${Number(item.line_total).toFixed(2)}</strong>
                        </div>
                      ))}

                      {vo.shipment && (
                        <div style={{ marginTop: 10, padding: 10, background: '#fff', borderRadius: 8, fontSize: '0.83rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Truck size={15} color="#2563eb" />
                          <span>
                            <strong>{vo.shipment.carrier}</strong> • Tracking: <code>{vo.shipment.tracking_number}</code> • Shipment Status: <StatusBadge status={vo.shipment.status} />
                          </span>
                        </div>
                      )}

                      {vo.return_request && (
                        <div style={{ marginTop: 8, padding: 10, background: '#fffbeb', borderRadius: 8, fontSize: '0.83rem' }}>
                          Return ({vo.return_request.request_type}): <StatusBadge status={vo.return_request.status} /> — {vo.return_request.reason}
                        </div>
                      )}

                      {vo.dispute && (
                        <div style={{ marginTop: 8, padding: 10, background: '#fef2f2', borderRadius: 8, fontSize: '0.83rem' }}>
                          Dispute: <StatusBadge status={vo.dispute.status} /> — {vo.dispute.category}
                          {vo.dispute.resolution_note && ` (${vo.dispute.resolution_note})`}
                        </div>
                      )}

                      {vo.history?.length > 0 && (
                        <div style={{ marginTop: 10, fontSize: '0.77rem', color: 'var(--ink-subtle)' }}>
                          <strong>Workflow History:</strong>{' '}
                          {vo.history.map((h) => `${h.new_status} (${new Date(h.created_at).toLocaleDateString()})`).join(' → ')}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Real-time Chat Drawer */}
      <OrderChatDrawer vendorOrder={chatOrder} onClose={() => setChatOrder(null)} />

      {/* Return/Replacement Modal */}
      <Modal
        open={Boolean(returnModalVo)}
        title={`Request Return / Replacement (${returnModalVo?.sub_order_number})`}
        onClose={() => setReturnModalVo(null)}
      >
        <form onSubmit={submitReturn}>
          <div className="field">
            <label>Resolution Type</label>
            <select
              className="select"
              value={returnForm.request_type}
              onChange={(e) => setReturnForm({ ...returnForm, request_type: e.target.value })}
            >
              <option value="refund">Full Refund</option>
              <option value="replacement">Product Replacement</option>
            </select>
          </div>
          <div className="field">
            <label>Reason *</label>
            <input
              className="input"
              required
              placeholder="e.g. Damaged on arrival / Wrong variant"
              value={returnForm.reason}
              onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Details</label>
            <textarea
              className="textarea"
              rows={3}
              value={returnForm.description}
              onChange={(e) => setReturnForm({ ...returnForm, description: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Evidence Photos (optional, up to 4)</label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => setReturnForm({ ...returnForm, files: Array.from(e.target.files) })}
            />
          </div>
          <button className="btn btn-primary" type="submit">Submit Request</button>
        </form>
      </Modal>

      {/* Dispute Modal */}
      <Modal
        open={Boolean(disputeModalVo)}
        title={`Open Dispute (${disputeModalVo?.sub_order_number})`}
        onClose={() => setDisputeModalVo(null)}
      >
        <form onSubmit={submitDispute}>
          <div className="field">
            <label>Dispute Category</label>
            <select
              className="select"
              value={disputeForm.category}
              onChange={(e) => setDisputeForm({ ...disputeForm, category: e.target.value })}
            >
              <option>Item Defect / Not as Described</option>
              <option>Package Not Received</option>
              <option>Rejected Return Escalation</option>
              <option>Incorrect Billing</option>
            </select>
          </div>
          <div className="field">
            <label>Description *</label>
            <textarea
              className="textarea"
              rows={4}
              required
              value={disputeForm.description}
              onChange={(e) => setDisputeForm({ ...disputeForm, description: e.target.value })}
            />
          </div>
          <button className="btn btn-danger" type="submit">Submit Dispute to Admin</button>
        </form>
      </Modal>
    </div>
  );
}
