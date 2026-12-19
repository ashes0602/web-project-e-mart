import { assetUrl } from '../api/client';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { cart, updateQty, removeItem } = useCart();
  const navigate = useNavigate();

  return (
    <div className="container page">
      <h1 style={{ marginBottom: 20 }}>Shopping Cart</h1>
      {cart.items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 52 }}>
          <ShoppingBag size={40} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
          <h3>Your cart is empty</h3>
          <p style={{ color: 'var(--ink-muted)' }}>Browse MarketSphere products across verified vendors.</p>
          <Link to="/catalog" className="btn btn-primary">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="split-layout">
          <div className="card">
            {cart.items.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 16,
                  alignItems: 'center',
                  padding: '14px 0',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <img
                  src={assetUrl(item.image_url || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80')}
                  alt={item.product_title}
                  style={{ width: 80, height: 80, borderRadius: 8, objectFit: 'cover' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 600 }}>
                    Sold by {item.vendor_name}
                  </div>
                  <Link to={`/products/${item.product_slug}`} style={{ fontWeight: 700, fontSize: '1rem' }}>
                    {item.product_title}
                  </Link>
                  <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                    {item.variant_name} • SKU: {item.sku}
                  </div>
                  <div style={{ fontWeight: 700, marginTop: 4 }}>
                    ${Number(item.effective_price).toFixed(2)}
                    {item.active_flash_sale && (
                      <span className="badge badge-amber" style={{ marginLeft: 8 }}>
                        Flash Price
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="number"
                    min={1}
                    max={item.available_stock}
                    value={item.quantity}
                    onChange={(e) => updateQty(item.id, Number(e.target.value))}
                    className="input"
                    style={{ width: 72 }}
                  />
                  <button className="icon-btn" onClick={() => removeItem(item.id)} title="Remove">
                    <Trash2 size={16} color="#dc2626" />
                  </button>
                </div>
                <div style={{ minWidth: 84, textAlign: 'right', fontWeight: 800 }}>
                  ${Number(item.line_total).toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 14 }}>Order Summary</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ color: 'var(--ink-muted)' }}>Subtotal</span>
              <strong>${Number(cart.subtotal).toFixed(2)}</strong>
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)', marginBottom: 16 }}>
              Multi-vendor carts are automatically split into per-vendor shipments at checkout. Try promo code{' '}
              <code>WELCOME10</code> or <code>SAVE20</code>.
            </div>
            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => navigate('/checkout')}
            >
              Proceed to Checkout <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
