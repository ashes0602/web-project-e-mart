import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    role: 'buyer',
    storeName: '',
    storeDescription: '',
  });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await register(form);
      showToast('Account created successfully!', 'success');
      if (user.role === 'vendor') navigate('/vendor/dashboard');
      else navigate('/');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container page" style={{ maxWidth: 520 }}>
      <div className="card">
        <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>Create MarketSphere Account</h1>
        <p style={{ margin: '0 0 18px', color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
          Register as a shopper or apply as a multi-vendor seller.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Account Type</label>
            <div style={{ display: 'flex', gap: 10 }}>
              {['buyer', 'vendor'].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`btn btn-sm ${form.role === r ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, textTransform: 'capitalize' }}
                  onClick={() => setForm({ ...form, role: r })}
                >
                  {r === 'buyer' ? 'Buyer / Shopper' : 'Seller / Vendor'}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Full Name *</label>
            <input className="input" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>

          <div className="grid grid-2">
            <div className="field">
              <label>Email *</label>
              <input type="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="field">
              <label>Phone</label>
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <label>Password (min 6 chars) *</label>
            <input type="password" minLength={6} className="input" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>

          {form.role === 'vendor' && (
            <div style={{ background: 'var(--bg)', padding: 14, borderRadius: 10, marginBottom: 14 }}>
              <div className="field">
                <label>Store Name *</label>
                <input className="input" required value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Store Description</label>
                <textarea className="textarea" rows={2} value={form.storeDescription} onChange={(e) => setForm({ ...form, storeDescription: e.target.value })} />
              </div>
            </div>
          )}

          <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: 16, textAlign: 'center', fontSize: '0.88rem' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
