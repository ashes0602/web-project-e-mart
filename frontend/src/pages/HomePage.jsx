import { assetUrl } from '../api/client';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles, Store, Truck, Zap } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/product/ProductCard';
import FlashSaleCountdown from '../components/product/FlashSaleCountdown';

export default function HomePage() {
  const { user } = useAuth();
  const [flashSales, setFlashSales] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    setApiError('');
    Promise.all([
      apiFetch('/flash-sales/active'),
      apiFetch('/products/recommendations?limit=8'),
      apiFetch('/vendors?status=approved'),
      apiFetch('/products/taxonomies'),
    ])
      .then(([fs, rec, ven, tax]) => {
        setFlashSales(fs.data || []);
        setRecommendations(rec.data || []);
        setVendors(ven.data || []);
        setCategories(tax.data?.categories || []);
      })
      .catch((err) => {
        setApiError(err.message || 'Unable to connect to MarketSphere API server.');
      });
  }, [user?.id]);

  return (
    <div>
      {/* Hero Section */}
      <section
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #0284c7 100%)',
          color: '#fff',
          padding: '44px 0',
        }}
      >
        <div className="container hero-grid">
          <div>
            <span
              className="badge"
              style={{ background: 'rgba(255,255,255,0.14)', color: '#e0f2fe', marginBottom: 14 }}
            >
              <Sparkles size={13} /> Multi-Vendor Marketplace & Order Fulfilment
            </span>
            <h1 className="hero-title" style={{ fontSize: '2.55rem', lineHeight: 1.12, margin: '0 0 16px', fontWeight: 800 }}>
              Shop verified independent sellers with real-time order tracking.
            </h1>
            <p style={{ fontSize: '1.05rem', color: '#cbd5e1', margin: '0 0 24px', maxWidth: 580 }}>
              MarketSphere unites curated storefronts, flash drops with reserved stock, split multi-vendor checkout, live buyer-seller order chat, and transparent returns.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/catalog" className="btn btn-primary" style={{ background: '#fff', color: '#0f172a' }}>
                Explore Catalog <ArrowRight size={16} />
              </Link>
              <Link
                to="/register"
                className="btn"
                style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(255,255,255,0.25)' }}
              >
                Become a Vendor
              </Link>
            </div>
          </div>

          <div className="grid grid-2" style={{ gap: 12 }}>
            {[
              { icon: ShieldCheck, title: 'Verified Vendors', desc: 'Reviewed documents & moderation' },
              { icon: Zap, title: 'Flash Drops', desc: 'Timed deals with limited stock' },
              { icon: Truck, title: 'Split Fulfilment', desc: 'Per-vendor tracking & invoices' },
              { icon: Store, title: 'Live Order Chat', desc: 'Direct Socket.IO seller support' },
            ].map((item, i) => (
              <div
                key={i}
                style={{
                  background: 'rgba(255,255,255,0.09)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  borderRadius: 12,
                  padding: 16,
                }}
              >
                <item.icon size={20} color="#38bdf8" />
                <div style={{ fontWeight: 700, marginTop: 8, fontSize: '0.95rem' }}>{item.title}</div>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1', marginTop: 2 }}>{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="container page">
        {apiError && (
          <div className="card" style={{ borderColor: '#fecaca', background: '#fef2f2', color: '#b91c1c', marginBottom: 20 }}>
            <strong>Live API Connection Issue:</strong> {apiError}. Make sure the backend server is running on port 5000.
          </div>
        )}
        {/* Category Pills */}
        {categories.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 32 }}>
            <Link to="/catalog" className="btn btn-primary btn-sm">
              All Categories
            </Link>
            {categories.map((c) => (
              <Link key={c.id} to={`/catalog?category=${c.slug}`} className="btn btn-secondary btn-sm">
                {c.name}
              </Link>
            ))}
          </div>
        )}

        {/* Scheduled Flash Sales */}
        {flashSales.length > 0 && (
          <section style={{ marginBottom: 44 }}>
            {flashSales.map((sale) => (
              <div
                key={sale.id}
                className="card"
                style={{
                  background: 'linear-gradient(135deg, #fffbeb 0%, #ffffff 60%)',
                  borderColor: '#fde68a',
                  marginBottom: 20,
                }}
              >
                <div className="card-header" style={{ flexWrap: 'wrap' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Zap size={20} color="#d97706" /> {sale.title}
                    </h2>
                    <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                      {sale.description}
                    </div>
                  </div>
                  <FlashSaleCountdown endsAt={sale.ends_at} />
                </div>

                <div className="grid grid-4">
                  {sale.items.map((item) => {
                    const pctSold = Math.min(
                      Math.round((item.sold_count / item.allocated_stock) * 100),
                      100
                    );
                    return (
                      <Link
                        key={item.id}
                        to={`/products/${item.product_slug}`}
                        className="card"
                        style={{ padding: 12 }}
                      >
                        <img
                          src={assetUrl(item.image_url)}
                          alt={item.product_title}
                          style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: 8, marginBottom: 10 }}
                        />
                        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{item.product_title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-subtle)' }}>
                          {item.variant_name} • {item.vendor_name}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 8 }}>
                          <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#d97706' }}>
                            ${Number(item.flash_price).toFixed(2)}
                          </span>
                          <span style={{ fontSize: '0.82rem', textDecoration: 'line-through', color: 'var(--ink-subtle)' }}>
                            ${Number(item.regular_price).toFixed(2)}
                          </span>
                        </div>
                        <div style={{ marginTop: 8 }}>
                          <div style={{ height: 6, background: '#fef3c7', borderRadius: 999, overflow: 'hidden' }}>
                            <div style={{ width: `${pctSold}%`, height: '100%', background: '#d97706' }} />
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#92400e', marginTop: 4, fontWeight: 600 }}>
                            {item.remaining_stock} of {item.allocated_stock} flash units left
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Personalized Recommendations */}
        <section style={{ marginBottom: 44 }}>
          <div className="card-header">
            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem' }}>
                {user ? 'Recommended For You' : 'Trending Products'}
              </h2>
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-subtle)' }}>
                {user
                  ? 'Personalized from your browsing, wishlist, and purchase history'
                  : 'Top-rated and best-selling items across verified vendors'}
              </div>
            </div>
            <Link to="/catalog" className="btn btn-secondary btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid grid-4">
            {recommendations.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>

        {/* Verified Storefronts */}
        <section>
          <div className="card-header">
            <h2 style={{ margin: 0, fontSize: '1.35rem' }}>Verified Storefronts</h2>
          </div>
          <div className="grid grid-3">
            {vendors.map((v) => (
              <Link key={v.id} to={`/vendors/${v.slug}`} className="card" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <img
                  src={assetUrl(v.logo_url || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=200&q=80')}
                  alt={v.store_name}
                  style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{v.store_name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                    {v.product_count} products • ★ {Number(v.store_rating || 4.7).toFixed(1)}
                  </div>
                  <span className="badge badge-green" style={{ marginTop: 6 }}>
                    Verified Store
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
