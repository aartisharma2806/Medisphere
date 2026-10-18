import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';

export const UnauthorizedPage = () => {
  const { role } = useAuth();

  return (
    <div className="card" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
      <div style={{
        width: '64px',
        height: '64px',
        borderRadius: '50%',
        backgroundColor: '#fee2e2',
        color: '#dc2626',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '2rem',
        margin: '0 auto 1.5rem',
        fontWeight: 'bold'
      }}>
        !
      </div>
      <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.75rem' }}>
        Access Denied (403)
      </h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
        Your account role (<strong>{role || 'Guest'}</strong>) does not have sufficient permissions
        to view this clinical or administrative area.
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
        <Link to={ROUTES.HOME} className="btn btn-secondary">
          Go to Home
        </Link>
        <Link to={ROUTES.LOGIN} className="btn btn-primary">
          Switch Account
        </Link>
      </div>
    </div>
  );
};

export default UnauthorizedPage;
