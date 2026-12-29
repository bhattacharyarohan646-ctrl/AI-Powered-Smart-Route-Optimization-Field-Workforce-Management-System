import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import FullScreenLoader from './components/common/LoadingScreen';

const getDashboardRouteByRole = (role) => {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'driver':
      return '/driver/dashboard';
    case 'customer':
      return '/customer/dashboard';
    case 'salesman':
      return '/salesman/dashboard';
    default:
      return '/login';
  }
};

const RoleProtectedRoute = ({ children, allowedRoles }) => {
  const { role, loading, isAuthenticated } = useAuth();

  if (loading && !role) {
    return <FullScreenLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // If the user is authenticated but the role is not yet determined or is null,
  // they should not be granted access. Redirect them to a safe page.
  if (!role) {
    return <Navigate to="/login" replace />;
  }

  return allowedRoles.includes(role) ? children : <Navigate to={getDashboardRouteByRole(role)} replace />;
};

export default RoleProtectedRoute;