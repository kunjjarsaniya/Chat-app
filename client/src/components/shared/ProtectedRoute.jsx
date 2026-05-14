import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore.js';

export default function ProtectedRoute() {
  const { authUser, isCheckingAuth } = useAuthStore();

  if (isCheckingAuth) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--wa-bg-app)' }}>
        <p style={{ color: 'var(--wa-text-muted)' }}>Loading...</p>
      </div>
    );
  }

  return authUser ? <Outlet /> : <Navigate to="/login" replace />;
}
