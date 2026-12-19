import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="container page">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          Loading session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container page">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <h2>Access Restricted</h2>
          <p style={{ color: 'var(--ink-muted)' }}>
            This section requires {roles.join(' or ')} role permissions.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
