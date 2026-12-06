import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import { AlertTriangleIcon } from '../../components/common/Icons';

export const UnauthorizedPage = () => {
  const { role } = useAuth();

  return (
    <div className="card" style={{ textAlign: 'center', padding: '2.5rem 2rem', maxWidth: '460px', margin: '0 auto' }}>
      <div
        style={{
          width: '56px',
          height: '56px',
          borderRadius: '14px',
          backgroundColor: 'var(--danger-bg)',
          color: 'var(--danger)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '1.15rem',
        }}
      >
        <AlertTriangleIcon size={26} />
      </div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.65rem' }}>
        Access Denied (403)
      </h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: 1.6, fontSize: '0.92rem' }}>
        Your signed-in role (<strong>{role || 'Guest'}</strong>) does not have permission to open this workspace view.
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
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
