import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_DEFAULT_REDIRECTS, ROLE_LABELS, ROUTES, WORKSPACE_LOGIN_ROUTES } from '../../utils/constants';

export const Navbar = () => {
  const { user, role, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      const targetLogin = WORKSPACE_LOGIN_ROUTES[role] || ROUTES.LOGIN;
      await logout();
      navigate(targetLogin);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const getDashboardPath = () => {
    if (!role) return ROUTES.HOME;
    return ROLE_DEFAULT_REDIRECTS[role] || ROUTES.PATIENT_DASHBOARD;
  };

  const getRoleBadgeClass = () => {
    if (!role) return 'badge-patient';
    if (role === 'ADMIN' || role === 'RECEPTIONIST') return 'badge-receptionist';
    if (role === 'LAB_STAFF' || role === 'LABORATORY_STAFF') return 'badge-laboratory';
    return `badge-${role.toLowerCase()}`;
  };

  return (
    <header
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-color)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        boxShadow: 'var(--shadow-xs)',
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: '66px',
          gap: '0.85rem',
          flexWrap: 'wrap',
          paddingTop: '0.5rem',
          paddingBottom: '0.5rem',
        }}
      >
        <Link to={ROUTES.HOME} style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', textDecoration: 'none' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '9px',
              background: 'linear-gradient(135deg, var(--navy-900), var(--primary-600))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '1.05rem',
              flexShrink: 0,
            }}
          >
            M+
          </div>
          <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--navy-900)', letterSpacing: '-0.02em' }}>
            Medi<span style={{ color: 'var(--primary-600)' }}>Sphere</span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
          {isAuthenticated ? (
            <>
              <Link to={getDashboardPath()} className="btn btn-outline btn-sm">
                Workspace
              </Link>
              <span className={`badge ${getRoleBadgeClass()}`}>
                {role === 'ADMIN' ? 'Receptionist' : ROLE_LABELS[role] || 'User'}
              </span>
              <span
                style={{
                  fontSize: '0.85rem',
                  color: 'var(--text-secondary)',
                  maxWidth: '210px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={user?.email}
              >
                {user?.email}
              </span>
              <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
                Sign Out
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <Link to={ROUTES.LOGIN} className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link to={ROUTES.REGISTER} className="btn btn-primary btn-sm">
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
