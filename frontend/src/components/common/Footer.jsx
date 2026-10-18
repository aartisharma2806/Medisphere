import React from 'react';

export const Footer = () => {
  return (
    <footer style={{
      borderTop: '1px solid var(--border-color)',
      backgroundColor: 'var(--bg-surface)',
      padding: '2rem 0',
      marginTop: 'auto',
      color: 'var(--text-secondary)',
      fontSize: '0.875rem'
    }}>
      <div className="container" style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem'
      }}>
        <div>
          <strong style={{ color: 'var(--text-main)' }}>MediSphere</strong> — Hospital Management System
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
            Secure, scalable, full-stack healthcare operations.
          </p>
        </div>
        <div>
          &copy; {new Date().getFullYear()} MediSphere Healthcare Systems. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
