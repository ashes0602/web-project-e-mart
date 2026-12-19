import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { apiFetch } from '../api/client';

export default function InvoicePage() {
  const { orderId } = useParams();
  const [invoice, setInvoice] = useState(null);

  useEffect(() => {
    apiFetch(`/finance/invoices/${orderId}`).then((res) => setInvoice(res.data));
  }, [orderId]);

  if (!invoice) {
    return (
      <div className="container page">
        <div className="card" style={{ padding: 48, textAlign: 'center' }}>Loading invoice...</div>
      </div>
    );
  }

  return (
    <div className="container page" style={{ maxWidth: 900 }}>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => window.print()}>
          <Printer size={16} /> Print / Save as PDF
        </button>
      </div>

      <div className="card" style={{ padding: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid var(--border)', paddingBottom: 20, marginBottom: 20 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.6rem' }}>MarketSphere Tax Invoice</h1>
            <div style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
              Order Number: <strong>{invoice.order_number}</strong>
            </div>
            <div style={{ color: 'var(--ink-subtle)', fontSize: '0.86rem' }}>
              Issued: {new Date(invoice.created_at).toLocaleString()}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 700 }}>Billed To</div>
            <div>{invoice.buyer_name}</div>
            <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>{invoice.buyer_email}</div>
            <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
              {invoice.shipping_address?.street_line1}, {invoice.shipping_address?.city}
            </div>
          </div>
        </div>

        {invoice.vendor_orders.map((vo) => (
          <div key={vo.id} style={{ marginBottom: 24 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: 'var(--primary)' }}>
              Sub-Order {vo.sub_order_number} — Vendor: {vo.store_name} {vo.vendor_tax_id ? `(NTN: ${vo.vendor_tax_id})` : ''}
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Product & Variant</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th>Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  {vo.items?.map((item) => (
                    <tr key={item.id}>
                      <td><code>{item.sku}</code></td>
                      <td>{item.product_title} ({item.variant_name})</td>
                      <td>{item.quantity}</td>
                      <td>${Number(item.unit_price).toFixed(2)}</td>
                      <td><strong>${Number(item.line_total).toFixed(2)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

        <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '2px solid var(--border)', paddingTop: 16 }}>
          <div style={{ width: 280, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal:</span>
              <span>${Number(invoice.subtotal_amount).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Shipping ({invoice.delivery_option}):</span>
              <span>${Number(invoice.shipping_fee).toFixed(2)}</span>
            </div>
            {Number(invoice.discount_amount) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                <span>Discount ({invoice.coupon_code}):</span>
                <span>-${Number(invoice.discount_amount).toFixed(2)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 800, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
              <span>Grand Total:</span>
              <span>${Number(invoice.total_amount).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
