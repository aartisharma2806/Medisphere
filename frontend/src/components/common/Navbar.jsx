import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_LABELS, ROUTES } from '../../utils/constants';

export const Navbar = () => {
  const { user, role, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate(ROUTES.LOGIN);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const getDashboardPath = () => {
    if (!role) return ROUTES.HOME;
    switch (role) {
      case 'ADMIN':
      case 'RECEPTIONIST': return ROUTES.RECEPTIONIST_DASHBOARD;
      case 'DOCTOR': return ROUTES.DOCTOR_DASHBOARD;
      case 'LABORATORY_STAFF':
      case 'LAB_STAFF': return ROUTES.LAB_DASHBOARD;
      case 'PATIENT':
      default: return ROUTES.PATIENT_DASHBOARD;
    }
  };

  return (
    <header style={{
      backgroundColor: 'var(--bg-surface)',
      borderBottom: '1px solid var(--border-color)',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      boxShadow: 'var(--shadow-sm)'
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '68px'
      }}>
        <Link to={ROUTES.HOME} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            backgroundColor: 'var(--primary-600)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 800,
            fontSize: '1.2rem'
          }}>
            M+
          </div>
          <div>
            <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
              Medi<span style={{ color: 'var(--primary-600)' }}>Sphere</span>
            </span>
          </div>
        </Link>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          {isAuthenticated ? (
            <>
              <Link to={getDashboardPath()} style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                Dashboard
              </Link>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className={`badge badge-${role === 'ADMIN' ? 'receptionist' : (role ? role.toLowerCase() : 'patient')}`}>
                  {role === 'ADMIN' ? 'Receptionist' : (ROLE_LABELS[role] || 'User')}
                </span>
                <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  {user?.email}
                </span>
                <button
                  onClick={handleLogout}
                  className="btn btn-secondary"
                  style={{ padding: '0.4rem 0.85rem', fontSize: '0.825rem' }}
                >
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <Link to={ROUTES.LOGIN} style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', textDecoration: 'none', marginRight: '0.25rem' }}>
                Sign in
              </Link>

              <Link to={ROUTES.REGISTER} className="btn btn-primary" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}>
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
