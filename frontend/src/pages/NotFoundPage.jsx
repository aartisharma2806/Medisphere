import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';

export const NotFoundPage = () => {
  return (
    <div className="container" style={{ textAlign: 'center', padding: '5rem 1rem' }}>
      <h1 style={{ fontSize: '4rem', fontWeight: 900, color: 'var(--primary-600)' }}>404</h1>
      <h2 style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>Page Not Found</h2>
      <p style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 2rem' }}>
        The clinical page or resource you requested could not be located on the MediSphere network.
      </p>
      <Link to={ROUTES.HOME} className="btn btn-primary">
        Return to Home
      </Link>
    </div>
  );
};

export default NotFoundPage;
