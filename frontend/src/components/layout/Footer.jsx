import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer
      className="no-print"
      style={{
        background: '#0f172a',
        color: '#cbd5e1',
        padding: '36px 0',
        marginTop: 40,
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 24,
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#fff' }}>
            MarketSphere
          </div>
          <div style={{ fontSize: '0.85rem', marginTop: 4, color: '#94a3b8' }}>
            Multi-Vendor E-Commerce & Order Fulfilment Platform • Group 5 (PERN Stack 5A)
          </div>
        </div>
        <div style={{ display: 'flex', gap: 18, fontSize: '0.86rem' }}>
          <Link to="/catalog">Browse Catalog</Link>
          <Link to="/register">Sell on MarketSphere</Link>
          <Link to="/login">Portal Login</Link>
        </div>
      </div>
    </footer>
  );
}
