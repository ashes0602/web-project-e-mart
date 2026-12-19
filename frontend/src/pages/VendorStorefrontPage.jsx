import { assetUrl } from '../api/client';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle, Star } from 'lucide-react';
import { apiFetch } from '../api/client';
import ProductCard from '../components/product/ProductCard';

export default function VendorStorefrontPage() {
  const { slugOrId } = useParams();
  const [vendor, setVendor] = useState(null);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    apiFetch(`/vendors/${slugOrId}`).then((res) => {
      setVendor(res.data);
      return apiFetch(`/products?vendorId=${res.data.id}&limit=24`).then((p) => {
        setProducts(p.items || []);
      });
    });
  }, [slugOrId]);

  if (!vendor) {
    return (
      <div className="container page">
        <div className="card" style={{ padding: 48, textAlign: 'center' }}>Loading vendor storefront...</div>
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          height: 220,
          background: `linear-gradient(rgba(15,23,42,0.55), rgba(15,23,42,0.75)), url(${
            assetUrl(vendor.banner_url) || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&q=80'
          }) center/cover`,
          color: '#fff',
          display: 'flex',
          alignItems: 'flex-end',
          paddingBottom: 24,
        }}
      >
        <div className="container" style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <img
            src={assetUrl(vendor.logo_url || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=200&q=80')}
            alt={vendor.store_name}
            style={{ width: 84, height: 84, borderRadius: 14, objectFit: 'cover', border: '3px solid #fff' }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ margin: 0, fontSize: '1.8rem' }}>{vendor.store_name}</h1>
              {vendor.status === 'approved' && (
                <span className="badge badge-green">
                  <CheckCircle size={12} /> Verified Seller
                </span>
              )}
            </div>
            <p style={{ margin: '6px 0 0', color: '#e2e8f0', maxWidth: 680 }}>{vendor.description}</p>
            <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: '0.85rem', color: '#cbd5e1' }}>
              <span>
                <Star size={14} fill="#f59e0b" color="#f59e0b" style={{ verticalAlign: 'middle' }} />{' '}
                {Number(vendor.store_rating || 4.7).toFixed(1)} Store Rating
              </span>
              <span>• {vendor.fulfilled_orders} Fulfilled Orders</span>
              <span>• {vendor.product_count} Products</span>
            </div>
          </div>
        </div>
      </div>

      <div className="container page">
        <h2 style={{ marginBottom: 16 }}>Store Catalog</h2>
        <div className="grid grid-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </div>
  );
}
