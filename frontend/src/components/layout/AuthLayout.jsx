import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';

export const AuthLayout = () => {
  const location = useLocation();
  const isWorkspaceHub = location.pathname === '/login' || location.pathname === '/auth/login';

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'var(--bg-page)',
        padding: '2rem 1rem',
      }}
    >
      <div style={{ marginBottom: '1.75rem', textAlign: 'center' }}>
        <Link
          to={ROUTES.HOME}
          style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.7rem' }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, var(--navy-900), var(--primary-600))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: 'var(--shadow-md)',
              fontWeight: 800,
              fontSize: '1.05rem',
            }}
          >
            M+
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy-900)', letterSpacing: '-0.02em', margin: 0 }}>
            Medi<span style={{ color: 'var(--primary-600)' }}>Sphere</span>
          </h1>
        </Link>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.45rem', fontWeight: 500 }}>
          Hospital Operations & Role-Verified Clinical Access
        </p>
      </div>

      <div style={{ width: '100%', maxWidth: isWorkspaceHub ? '960px' : '460px' }}>
        <Outlet />
      </div>
    </div>
  );
};

export default AuthLayout;
