import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { ROUTES } from '../utils/constants';

/**
 * Route guard component enforcing authentication and role-based permissions.
 *
 * @param {Object} props
 * @param {Array<string>} [props.allowedRoles] - Optional list of permitted roles (e.g., ['ADMIN', 'DOCTOR'])
 * @param {React.ReactNode} props.children - Protected component to render if access granted
 */
export const ProtectedRoute = ({ allowedRoles = [], children }) => {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner message="Verifying security credentials..." />;
  }

  if (!isAuthenticated) {
    // Redirect unauthenticated visitors to login, preserving intended return route
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    // Redirect authenticated users to unauthorized view if role is insufficient
    return <Navigate to={ROUTES.UNAUTHORIZED} replace />;
  }

  return children;
};

export default ProtectedRoute;
