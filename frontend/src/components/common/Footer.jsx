import React from 'react';

export const Footer = () => {
  return (
    <footer
      style={{
        borderTop: '1px solid var(--border-color)',
        backgroundColor: 'var(--bg-surface)',
        padding: '1.75rem 0',
        marginTop: 'auto',
        color: 'var(--text-secondary)',
        fontSize: '0.85rem',
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <div>
          <strong style={{ color: 'var(--navy-900)' }}>MediSphere</strong> — Healthcare Operations & Patient Care Platform
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.2rem' }}>
            Role-based clinical, diagnostics, front-desk, and patient portal workflows.
          </p>
        </div>
        <div style={{ color: 'var(--text-muted)' }}>
          &copy; {new Date().getFullYear()} MediSphere Healthcare Systems. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
