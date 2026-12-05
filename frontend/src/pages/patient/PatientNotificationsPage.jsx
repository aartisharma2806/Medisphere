import React from 'react';
import { Link } from 'react-router-dom';

export const PatientNotificationsPage = () => {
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
          Notifications & Alerts
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.925rem', marginTop: '0.35rem' }}>
          Real-time appointment reminders, lab result availability notices, and prescription alerts.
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
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </div>

        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
          Notification Center
        </h2>
        <p style={{ color: '#64748b', fontSize: '0.95rem', maxWidth: '580px', margin: '0 auto 1.5rem', lineHeight: 1.6 }}>
          The Patient Portal navigation layout is active. The header bell icon provides quick notifications preview. Comprehensive event feed and message management are scheduled for implementation in subsequent phases.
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
            Check Appointments
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PatientNotificationsPage;

