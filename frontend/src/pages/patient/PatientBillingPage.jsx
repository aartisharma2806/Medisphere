import React from 'react';
import { Link } from 'react-router-dom';

export const PatientBillingPage = () => {
  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#0d9488',
              backgroundColor: 'rgba(13, 148, 136, 0.1)',
              padding: '0.2rem 0.55rem',
              borderRadius: '4px',
            }}
          >
            Phase 2 Layout Integration Active
          </span>
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
          Billing & Payments
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.925rem', marginTop: '0.35rem' }}>
          View consultation invoices, lab service billing statements, and payment receipts.
        </p>
      </div>

      {/* Notice Card */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '2.5rem',
          textAlign: 'center',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: 'rgba(13, 148, 136, 0.1)',
            color: '#0d9488',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.25rem',
          }}
        >
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <line x1="2" y1="10" x2="22" y2="10" />
            <line x1="6" y1="16" x2="10" y2="16" />
          </svg>
        </div>

        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
          Invoices & Financial Summary
        </h2>
        <p style={{ color: '#64748b', fontSize: '0.95rem', maxWidth: '580px', margin: '0 auto 1.5rem', lineHeight: 1.6 }}>
          The Patient Portal navigation layout is active. Billing itemization, insurance claims status, and online payment settlement coordination are scheduled for implementation in subsequent phases.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <Link
            to="/patient/dashboard"
            style={{
              padding: '0.6rem 1.25rem',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 600,
              textDecoration: 'none',
              boxShadow: '0 2px 4px rgba(13, 148, 136, 0.25)',
            }}
          >
            ← Back to Overview
          </Link>
          <Link
            to="/patient/appointments"
            style={{
              padding: '0.6rem 1.25rem',
              backgroundColor: '#f1f5f9',
              color: '#334155',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 600,
              textDecoration: 'none',
              border: '1px solid #cbd5e1',
            }}
          >
            View Appointments
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PatientBillingPage;

