import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_ROUTES } from '../constants/navigation';
import LoadingScreen from '../components/common/LoadingScreen';

/**
 * Role-based protected route wrapper
 */
export default function ProtectedRoute({ allowedRoles = [] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingScreen />;
  }

  // Not authenticated
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Role check
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // Redirect to their own dashboard
    const redirect = DEFAULT_ROUTES[user.role] || '/dashboard';
    return <Navigate to={redirect} replace />;
  }

  return <Outlet />;
}
