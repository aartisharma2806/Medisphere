import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { ROUTES, USER_ROLES } from '../utils/constants';

/**
 * Determine the dedicated workspace login route based on the requested path or required roles.
 */
const getWorkspaceLoginRoute = (pathname = '', allowedRoles = []) => {
  if (pathname.startsWith('/doctor') || allowedRoles.includes(USER_ROLES.DOCTOR)) {
    return ROUTES.DOCTOR_LOGIN;
  }
  if (pathname.startsWith('/receptionist') || allowedRoles.includes(USER_ROLES.RECEPTIONIST)) {
    return ROUTES.RECEPTIONIST_LOGIN;
  }
  if (
    pathname.startsWith('/laboratory') ||
    allowedRoles.includes(USER_ROLES.LABORATORY) ||
    allowedRoles.includes(USER_ROLES.LABORATORY_STAFF)
  ) {
    return ROUTES.LAB_LOGIN;
  }
  if (
    pathname.startsWith('/admin') ||
    (allowedRoles.length === 1 && allowedRoles[0] === USER_ROLES.ADMIN)
  ) {
    return ROUTES.RECEPTIONIST_LOGIN;
  }
  if (pathname.startsWith('/patient') || allowedRoles.includes(USER_ROLES.PATIENT)) {
    return ROUTES.PATIENT_LOGIN;
  }
  return ROUTES.LOGIN;
};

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
    // Redirect unauthenticated visitors directly to their specific workspace login page
    const targetLogin = getWorkspaceLoginRoute(location.pathname, allowedRoles);
    return <Navigate to={targetLogin} state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    // Redirect authenticated users to unauthorized view if role is insufficient
    return <Navigate to={ROUTES.UNAUTHORIZED} replace />;
  }

  return children;
};

export default ProtectedRoute;
