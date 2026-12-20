import { assetUrl, formatPKR } from '../../api/client';
import { Link } from 'react-router-dom';
import { Heart, Star, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { wishlist, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const isWishlisted = wishlist.some((w) => w.id === product.id);
  const flash = product.active_flash_sale;
  const displayPrice = flash ? Number(flash.flash_price) : Number(product.min_price || 0);

  async function handleWishlist(e) {
    e.preventDefault();
    if (!user) {
      showToast('Sign in to save products to your wishlist.', 'info');
      return;
    }
    try {
      const saved = await toggleWishlist(product.id);
      showToast(saved ? 'Added to wishlist' : 'Removed from wishlist', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <Link
      to={`/products/${product.slug || product.id}`}
      className="card"
      style={{
        padding: 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
      }}
    >
      <div style={{ position: 'relative', aspectRatio: '4/3', background: '#f1f5f9', overflow: 'hidden' }}>
        <img
          src={assetUrl(product.primary_image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80')}
          alt={product.title}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        {flash && (
          <span
            className="badge badge-amber"
            style={{ position: 'absolute', top: 10, left: 10, boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}
          >
            <Zap size={12} /> Flash Deal
          </span>
        )}
        <button
          onClick={handleWishlist}
          className="icon-btn"
          style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(255,255,255,0.92)' }}
          aria-label="Toggle wishlist"
        >
          <Heart size={16} fill={isWishlisted ? '#dc2626' : 'none'} color={isWishlisted ? '#dc2626' : '#0f172a'} />
        </button>
      </div>

      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)' }}>
          {product.vendor_name}
        </div>
        <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--ink)', lineHeight: 1.35 }}>
          {product.title}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          <Star size={14} fill="#f59e0b" color="#f59e0b" />
          <span>{Number(product.avg_rating || 0).toFixed(1)}</span>
          <span>({product.review_count || 0})</span>
          {product.category_name && <span>• {product.category_name}</span>}
        </div>

        <div style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--ink)' }}>
              {formatPKR(displayPrice)}
            </span>
            {flash && (
              <span
                style={{
                  marginLeft: 8,
                  fontSize: '0.82rem',
                  color: 'var(--ink-subtle)',
                  textDecoration: 'line-through',
                }}
              >
                {formatPKR(product.min_price)}
              </span>
            )}
          </div>
          {product.available_stock !== undefined && (
            <span style={{ fontSize: '0.75rem', color: product.available_stock > 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
              {product.available_stock > 0 ? `${product.available_stock} in stock` : 'Out of stock'}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
