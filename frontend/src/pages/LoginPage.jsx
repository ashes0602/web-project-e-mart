import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  { label: 'Buyer (Ali)', email: 'buyer.ali@marketsphere.com', password: 'Password123!' },
  { label: 'Vendor (TechNova)', email: 'vendor.technova@marketsphere.com', password: 'Password123!' },
  { label: 'Operations', email: 'ops@marketsphere.com', password: 'Password123!' },
  { label: 'Admin', email: 'admin@marketsphere.com', password: 'Password123!' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function doLogin(eMail, pwd) {
    setLoading(true);
    try {
      const user = await login(eMail, pwd);
      showToast(`Welcome back, ${user.full_name}!`, 'success');
      if (user.role === 'vendor') navigate('/vendor/dashboard');
      else if (user.role === 'operations') navigate('/operations/dashboard');
      else if (user.role === 'admin') navigate('/admin/dashboard');
      else navigate('/');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container page" style={{ maxWidth: 460 }}>
      <div className="card">
        <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>Sign In to MarketSphere</h1>
        <p style={{ margin: '0 0 20px', color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
          Role-based access for Buyers, Vendors, Operations & Admins.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            doLogin(email, password);
          }}
        >
          <div className="field">
            <label>Email Address</label>
            <input type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" className="input" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-subtle)', marginBottom: 8 }}>
            QUICK DEMO ROLE LOGIN (Password123!)
          </div>
          <div className="grid grid-2" style={{ gap: 8 }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                  doLogin(acc.email, acc.password);
                }}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 18, textAlign: 'center', fontSize: '0.88rem' }}>
          New here? <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>Create an account</Link>
        </div>
      </div>
    </div>
  );
}
