import React from 'react';

export const LoadingSpinner = ({ message = 'Loading MediSphere...' }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '220px',
        gap: '0.875rem',
        padding: '1.5rem',
      }}
    >
      <div className="ms-spinner" aria-hidden="true" />
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 500 }}>{message}</p>
    </div>
  );
};

export default LoadingSpinner;
