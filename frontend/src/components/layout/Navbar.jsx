import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Heart, LogOut, Menu, Package, Search, ShoppingBag, Store, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { apiFetch } from '../../api/client';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount, wishlist } = useCart();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifs, setNotifs] = useState({ items: [], unreadCount: 0 });

  async function fetchNotifications() {
    if (!user) return;
    try {
      const res = await apiFetch('/notifications');
      setNotifs(res.data);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    fetchNotifications();
    const onNotif = () => fetchNotifications();
    window.addEventListener('marketsphere:notification', onNotif);
    return () => window.removeEventListener('marketsphere:notification', onNotif);
  }, [user?.id]);

  function handleSearch(e) {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(`/catalog?q=${encodeURIComponent(search.trim())}`);
  }

  async function markAllRead() {
    await apiFetch('/notifications/read-all', { method: 'POST' });
    fetchNotifications();
  }

  async function markOneRead(n) {
    if (!n.is_read) {
      await apiFetch(`/notifications/${n.id}/read`, { method: 'PATCH' });
      fetchNotifications();
    }
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  }

  return (
    <header className="navbar no-print">
      <div className="container navbar-inner">
        <Link to="/" className="brand-logo" onClick={() => setMobileMenuOpen(false)}>
          <span className="brand-mark">M</span>
          <span>MarketSphere</span>
        </Link>

        <form className="nav-search desktop-only" onSubmit={handleSearch}>
          <Search size={16} color="#64748b" />
          <input
            placeholder="Search products, brands, or SKUs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>

        <nav className="nav-actions">
          <Link to="/catalog" className="btn btn-secondary btn-sm desktop-only">
            Catalog
          </Link>

          {user?.role === 'buyer' && (
            <>
              <Link to="/orders" className="btn btn-secondary btn-sm desktop-only">
                <Package size={15} /> Orders
              </Link>
              <Link to="/wishlist" className="icon-btn" title="Wishlist">
                <Heart size={18} />
                {wishlist.length > 0 && <span className="icon-badge">{wishlist.length}</span>}
              </Link>
              <Link to="/cart" className="icon-btn" title="Cart">
                <ShoppingBag size={18} />
                {cartCount > 0 && <span className="icon-badge">{cartCount}</span>}
              </Link>
            </>
          )}

          {user?.role === 'vendor' && (
            <Link to="/vendor/dashboard" className="btn btn-primary btn-sm desktop-only">
              <Store size={15} /> Vendor Portal
            </Link>
          )}
          {user?.role === 'operations' && (
            <Link to="/operations/dashboard" className="btn btn-primary btn-sm desktop-only">
              Operations Portal
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin/dashboard" className="btn btn-primary btn-sm desktop-only">
              Admin Console
            </Link>
          )}

          {user && (
            <div style={{ position: 'relative' }}>
              <button
                className="icon-btn"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  fetchNotifications();
                }}
                title="Notifications"
              >
                <Bell size={18} />
                {notifs.unreadCount > 0 && (
                  <span className="icon-badge">{notifs.unreadCount}</span>
                )}
              </button>
              {notifOpen && (
                <div
                  className="card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 46,
                    width: 'min(340px, 90vw)',
                    maxHeight: 380,
                    overflowY: 'auto',
                    zIndex: 80,
                    padding: 14,
                    boxShadow: 'var(--shadow-md)',
                  }}
                >
                  <div className="card-header" style={{ marginBottom: 10 }}>
                    <strong style={{ fontSize: '0.9rem' }}>Notifications</strong>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={markAllRead}
                      style={{ padding: '3px 8px', fontSize: '0.75rem' }}
                    >
                      Mark all read
                    </button>
                  </div>
                  {notifs.items.length === 0 ? (
                    <div style={{ color: 'var(--ink-subtle)', fontSize: '0.84rem', padding: 12 }}>
                      No notifications yet.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {notifs.items.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => markOneRead(n)}
                          style={{
                            padding: 10,
                            borderRadius: 8,
                            background: n.is_read ? 'var(--bg)' : 'var(--primary-soft)',
                            cursor: 'pointer',
                            border: '1px solid var(--border)',
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{n.title}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                            {n.message}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="desktop-only" style={{ alignItems: 'center', gap: 8 }}>
              <span
                className="badge badge-slate"
                style={{ padding: '6px 10px', textTransform: 'none' }}
              >
                <User size={13} /> {user.full_name.split(' ')[0]} ({user.role})
              </span>
              <button
                className="icon-btn"
                title="Sign out"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="desktop-only" style={{ gap: 8 }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Join
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            className="icon-btn mobile-only"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </nav>
      </div>

      {/* Mobile / Tablet Slide-Down Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-drawer">
          <form className="nav-search" style={{ maxWidth: '100%' }} onSubmit={handleSearch}>
            <Search size={16} color="#64748b" />
            <input
              placeholder="Search products, brands, or SKUs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>
          <Link to="/catalog" className="btn btn-secondary" onClick={() => setMobileMenuOpen(false)}>
            Browse Catalog
          </Link>
          {user?.role === 'buyer' && (
            <Link to="/orders" className="btn btn-secondary" onClick={() => setMobileMenuOpen(false)}>
              <Package size={15} /> My Orders
            </Link>
          )}
          {user?.role === 'vendor' && (
            <Link to="/vendor/dashboard" className="btn btn-primary" onClick={() => setMobileMenuOpen(false)}>
              <Store size={15} /> Vendor Portal
            </Link>
          )}
          {user?.role === 'operations' && (
            <Link to="/operations/dashboard" className="btn btn-primary" onClick={() => setMobileMenuOpen(false)}>
              Operations Portal
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin/dashboard" className="btn btn-primary" onClick={() => setMobileMenuOpen(false)}>
              Admin Console
            </Link>
          )}
          {user ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
              <span className="badge badge-slate" style={{ textTransform: 'none' }}>
                <User size={13} /> {user.full_name} ({user.role})
              </span>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                  navigate('/');
                }}
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          ) : (
            <div className="grid grid-2" style={{ gap: 8 }}>
              <Link to="/login" className="btn btn-secondary" onClick={() => setMobileMenuOpen(false)}>
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary" onClick={() => setMobileMenuOpen(false)}>
                Join
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
