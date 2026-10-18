import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';

export const AuthLayout = () => {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'var(--bg-page)',
      padding: '2rem 1rem'
    }}>
      <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <Link to={ROUTES.HOME} style={{ textDecoration: 'none' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Medi<span style={{ color: 'var(--primary-600)' }}>Sphere</span>
          </h1>
        </Link>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
          Hospital Management & Clinical Operations
        </p>
      </div>

      <div style={{ width: '100%', maxWidth: '440px' }}>
        <Outlet />
      </div>
    </div>
  );
};

export default AuthLayout;
