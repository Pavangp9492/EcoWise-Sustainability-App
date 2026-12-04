import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading, isConfigured } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '65vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.85rem'
        }}
      >
        <div className="spinner" />
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
          Loading your EcoWise session...
        </p>
      </div>
    );
  }

  if (!isConfigured || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
