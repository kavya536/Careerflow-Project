import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function GuestRoute() {
  const { token, ready } = useAuth();
  if (!ready) return <div className="boot">Loading CareerFlow…</div>;
  if (token) return <Navigate to="/" replace />;
  return <Outlet />;
}
