import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../api/client';
import ProductCard from '../components/product/ProductCard';
import Pagination from '../components/common/Pagination';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [taxonomies, setTaxonomies] = useState({ categories: [], brands: [], tags: [] });
  const [vendors, setVendors] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const filters = {
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    brand: searchParams.get('brand') || '',
    vendorId: searchParams.get('vendorId') || '',
    tag: searchParams.get('tag') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minRating: searchParams.get('minRating') || '',
    inStock: searchParams.get('inStock') || '',
    flashSaleOnly: searchParams.get('flashSaleOnly') || '',
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page') || 1),
  };

  useEffect(() => {
    Promise.all([
      apiFetch('/products/taxonomies'),
      apiFetch('/vendors?status=approved'),
    ]).then(([t, v]) => {
      setTaxonomies(t.data);
      setVendors(v.data);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    Object.entries(filters).forEach(([k, val]) => {
      if (val !== '' && val !== null && val !== undefined) qs.set(k, String(val));
    });
    qs.set('limit', '12');

    apiFetch(`/products?${qs.toString()}`)
      .then((res) => {
        setProducts(res.items || []);
        setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .finally(() => setLoading(false));
  }, [searchParams.toString()]);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams({});
  }

  return (
    <div className="container page">
      <div className="mobile-only" style={{ marginBottom: 12, width: '100%' }}>
        <button
          className="btn btn-secondary"
          style={{ width: '100%' }}
          onClick={() => setShowMobileFilters((s) => !s)}
        >
          <SlidersHorizontal size={16} /> {showMobileFilters ? 'Hide Filters' : 'Show Search & Filters'}
        </button>
      </div>
      <div className="catalog-layout">
        {/* Filter Sidebar */}
        <aside className={`card ${showMobileFilters ? '' : 'desktop-only'}`} style={{ flexDirection: 'column' }}>
          <div className="card-header">
            <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <SlidersHorizontal size={16} /> Filters
            </span>
            <button className="btn btn-secondary btn-sm" onClick={clearFilters}>
              Reset
            </button>
          </div>

          <div className="field">
            <label>Search Keyword / SKU</label>
            <input
              className="input"
              placeholder="e.g. headphones, KP-75"
              value={filters.q}
              onChange={(e) => updateFilter('q', e.target.value)}
            />
          </div>

          <div className="field">
            <label>Category</label>
            <select
              className="select"
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
            >
              <option value="">All Categories</option>
              {taxonomies.categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Brand</label>
            <select
              className="select"
              value={filters.brand}
              onChange={(e) => updateFilter('brand', e.target.value)}
            >
              <option value="">All Brands</option>
              {taxonomies.brands.map((b) => (
                <option key={b.id} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Vendor Store</label>
            <select
              className="select"
              value={filters.vendorId}
              onChange={(e) => updateFilter('vendorId', e.target.value)}
            >
              <option value="">All Vendors</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.store_name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Tag</label>
            <select
              className="select"
              value={filters.tag}
              onChange={(e) => updateFilter('tag', e.target.value)}
            >
              <option value="">All Tags</option>
              {taxonomies.tags.map((t) => (
                <option key={t.id} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-2" style={{ gap: 8 }}>
            <div className="field">
              <label>Min PKR</label>
              <input
                type="number"
                className="input"
                value={filters.minPrice}
                onChange={(e) => updateFilter('minPrice', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Max PKR</label>
              <input
                type="number"
                className="input"
                value={filters.maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label>Minimum Rating</label>
            <select
              className="select"
              value={filters.minRating}
              onChange={(e) => updateFilter('minRating', e.target.value)}
            >
              <option value="">Any rating</option>
              <option value="4.5">4.5 ★ & up</option>
              <option value="4">4.0 ★ & up</option>
              <option value="3">3.0 ★ & up</option>
            </select>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', marginBottom: 8 }}>
            <input
              type="checkbox"
              checked={filters.inStock === 'true'}
              onChange={(e) => updateFilter('inStock', e.target.checked ? 'true' : '')}
            />
            In stock only
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
            <input
              type="checkbox"
              checked={filters.flashSaleOnly === 'true'}
              onChange={(e) => updateFilter('flashSaleOnly', e.target.checked ? 'true' : '')}
            />
            Active flash sale only
          </label>
        </aside>

        {/* Results */}
        <div>
          <div className="card" style={{ marginBottom: 20, padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ fontWeight: 700 }}>
              {pagination.total} product{pagination.total === 1 ? '' : 's'} found
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>Sort by:</span>
              <select
                className="select"
                style={{ width: 180 }}
                value={filters.sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
              >
                <option value="newest">Newest</option>
                <option value="bestselling">Best Selling</option>
                <option value="rating">Highest Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: 48 }}>
              Loading products...
            </div>
          ) : products.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 48 }}>
              <h3>No matching products</h3>
              <p style={{ color: 'var(--ink-muted)' }}>Try adjusting or resetting your filters.</p>
            </div>
          ) : (
            <div className="grid grid-3">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(p) => updateFilter('page', String(p))}
          />
        </div>
      </div>
    </div>
  );
}
