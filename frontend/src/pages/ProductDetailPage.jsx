import { assetUrl } from '../api/client';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle, Heart, ShoppingBag, Star, Store, Zap } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/product/ProductCard';
import FlashSaleCountdown from '../components/product/FlashSaleCountdown';

export default function ProductDetailPage() {
  const { idOrSlug } = useParams();
  const { user } = useAuth();
  const { addToCart, wishlist, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [qty, setQty] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [loading, setLoading] = useState(true);

  async function loadProduct() {
    setLoading(true);
    try {
      const res = await apiFetch(`/products/${idOrSlug}`);
      const p = res.data;
      setProduct(p);
      setSelectedImage(p.images?.[0]?.image_url || '');
      setSelectedVariant(p.variants?.[0] || null);
      const revRes = await apiFetch(`/reviews/product/${p.id}`);
      setReviews(revRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProduct();
  }, [idOrSlug]);

  if (loading) {
    return (
      <div className="container page">
        <div className="card" style={{ padding: 48, textAlign: 'center' }}>Loading product details...</div>
      </div>
    );
  }
  if (!product) {
    return (
      <div className="container page">
        <div className="card" style={{ padding: 48, textAlign: 'center' }}>Product not found.</div>
      </div>
    );
  }

  const activeFlash = selectedVariant?.active_flash_sale;
  const effectivePrice = activeFlash
    ? Number(activeFlash.flash_price)
    : Number(selectedVariant?.price || 0);
  const available = selectedVariant ? selectedVariant.available_stock : 0;
  const isWishlisted = wishlist.some((w) => w.id === product.id);

  async function handleAddToCart() {
    if (!user) {
      showToast('Please sign in as a buyer to add items to your cart.', 'info');
      return;
    }
    if (user.role !== 'buyer') {
      showToast('Only buyer accounts can place orders in the shopping cart.', 'info');
      return;
    }
    try {
      await addToCart(selectedVariant.id, qty);
      showToast('Added to cart!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleSubmitReview(e) {
    e.preventDefault();
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: {
          product_id: product.id,
          rating: Number(reviewForm.rating),
          title: reviewForm.title,
          comment: reviewForm.comment,
        },
      });
      showToast('Verified review published!', 'success');
      setReviewForm({ rating: 5, title: '', comment: '' });
      loadProduct();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="container page">
      <div className="grid grid-2" style={{ gap: 32, alignItems: 'start' }}>
        {/* Image Gallery */}
        <div className="card" style={{ padding: 16 }}>
          <div style={{ aspectRatio: '4/3', borderRadius: 10, overflow: 'hidden', background: '#f1f5f9', marginBottom: 12 }}>
            <img
              src={assetUrl(selectedImage || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80')}
              alt={product.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
          {product.images?.length > 1 && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {product.images.map((img) => (
                <img
                  key={img.id}
                  src={assetUrl(img.image_url)}
                  alt={img.alt_text || product.title}
                  onClick={() => setSelectedImage(img.image_url)}
                  style={{
                    width: 72,
                    height: 72,
                    objectFit: 'cover',
                    borderRadius: 8,
                    cursor: 'pointer',
                    border: selectedImage === img.image_url ? '2px solid var(--primary)' : '1px solid var(--border)',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Variant Selector */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Link to={`/vendors/${product.vendor_slug}`} className="badge badge-blue">
              <Store size={13} /> {product.vendor_name}
            </Link>
            <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              {product.category_name} {product.brand_name ? `• ${product.brand_name}` : ''}
            </span>
          </div>

          <h1 style={{ margin: '8px 0', fontSize: '1.75rem', lineHeight: 1.2 }}>{product.title}</h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Star size={16} fill="#f59e0b" color="#f59e0b" />
            <strong>{Number(product.avg_rating || 0).toFixed(1)}</strong>
            <span style={{ color: 'var(--ink-subtle)', fontSize: '0.88rem' }}>
              ({product.review_count} verified reviews • {product.total_sold} sold)
            </span>
          </div>

          {/* Pricing + Flash Sale */}
          <div style={{ padding: 14, background: 'var(--bg)', borderRadius: 10, marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '1.9rem', fontWeight: 800 }}>
                ${effectivePrice.toFixed(2)}
              </span>
              {(activeFlash || selectedVariant?.compare_at_price) && (
                <span style={{ textDecoration: 'line-through', color: 'var(--ink-subtle)', fontSize: '1.05rem' }}>
                  ${Number(activeFlash ? selectedVariant.price : selectedVariant.compare_at_price).toFixed(2)}
                </span>
              )}
              {activeFlash && <FlashSaleCountdown endsAt={activeFlash.ends_at} />}
            </div>
            {activeFlash && (
              <div style={{ fontSize: '0.82rem', color: '#b45309', marginTop: 6, fontWeight: 600 }}>
                <Zap size={13} style={{ verticalAlign: 'middle' }} /> Flash Sale active — {activeFlash.remaining} unit(s) left at this price
              </div>
            )}
          </div>

          <p style={{ color: 'var(--ink-muted)', marginBottom: 18 }}>{product.description}</p>

          {/* Variants */}
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 8 }}>
              Select Variant (SKU: {selectedVariant?.sku})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {product.variants?.map((v) => {
                const isSelected = selectedVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => {
                      setSelectedVariant(v);
                      setQty(1);
                    }}
                  >
                    {v.variant_name} — ${Number(v.active_flash_sale ? v.active_flash_sale.flash_price : v.price).toFixed(2)}
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: '0.82rem', marginTop: 8, color: available > 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
              {available > 0 ? `${available} unit(s) available` : 'Currently out of stock'}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 18 }}>
            <input
              type="number"
              min={1}
              max={Math.max(available, 1)}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
              className="input"
              style={{ width: 84 }}
            />
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={available <= 0}
              onClick={handleAddToCart}
            >
              <ShoppingBag size={17} /> Add to Cart
            </button>
            <button
              className="btn btn-secondary"
              onClick={async () => {
                if (!user) return showToast('Sign in to save to wishlist.', 'info');
                const saved = await toggleWishlist(product.id);
                showToast(saved ? 'Saved to wishlist' : 'Removed from wishlist', 'success');
              }}
            >
              <Heart size={17} fill={isWishlisted ? '#dc2626' : 'none'} color={isWishlisted ? '#dc2626' : 'currentColor'} />
            </button>
          </div>

          {/* Tags & Specs */}
          {product.tags?.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {product.tags.map((t) => (
                <Link key={t.id} to={`/catalog?tag=${t.slug}`} className="badge badge-slate">
                  #{t.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <div className="grid grid-2" style={{ marginTop: 32, alignItems: 'start' }}>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>
            Verified Buyer Reviews ({reviews.length})
          </h3>
          {reviews.length === 0 ? (
            <div style={{ color: 'var(--ink-subtle)' }}>No reviews yet for this product.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {reviews.map((r) => (
                <div key={r.id} style={{ paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{r.title || `${r.rating} Star Review`}</strong>
                    <span className="badge badge-green">
                      <CheckCircle size={12} /> Verified Purchase
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-subtle)', margin: '4px 0' }}>
                    {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} • by {r.buyer_name}
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: 'var(--ink-muted)' }}>{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 6 }}>Write a Verified Review</h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)', marginTop: 0, marginBottom: 14 }}>
            Only buyers with a delivered order containing this product can submit a verified review.
          </p>
          <form onSubmit={handleSubmitReview}>
            <div className="field">
              <label>Rating</label>
              <select
                className="select"
                value={reviewForm.rating}
                onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
              >
                <option value="5">5 - Excellent</option>
                <option value="4">4 - Very Good</option>
                <option value="3">3 - Good</option>
                <option value="2">2 - Fair</option>
                <option value="1">1 - Poor</option>
              </select>
            </div>
            <div className="field">
              <label>Review Headline</label>
              <input
                className="input"
                placeholder="Summarize your experience"
                value={reviewForm.title}
                onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Review Details *</label>
              <textarea
                className="textarea"
                rows={3}
                required
                placeholder="Share quality, fit, or delivery feedback..."
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={user?.role !== 'buyer'}>
              Submit Verified Review
            </button>
          </form>
        </div>
      </div>

      {/* Similar Products */}
      {product.similar_products?.length > 0 && (
        <section style={{ marginTop: 36 }}>
          <h3 style={{ marginBottom: 16 }}>Similar Products</h3>
          <div className="grid grid-4">
            {product.similar_products.map((sp) => (
              <ProductCard key={sp.id} product={sp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
