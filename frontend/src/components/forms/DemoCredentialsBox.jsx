import React from 'react';
import { DEMO_CREDENTIALS, SHOW_DEMO_CREDENTIALS } from '../../config/demoCredentials';

/**
 * Reusable card showing public non-admin demo login credentials for visitors
 * with optional 1-click form auto-fill.
 */
export const DemoCredentialsBox = ({
  roles = [],
  onFill,
  title = 'Explore with Demo Credentials',
}) => {
  if (!SHOW_DEMO_CREDENTIALS) return null;

  const accounts = roles
    .map((r) => DEMO_CREDENTIALS[r])
    .filter(Boolean);

  if (accounts.length === 0) return null;

  return (
    <div
      style={{
        marginTop: '1.25rem',
        padding: '0.9rem 1rem',
        borderRadius: '10px',
        backgroundColor: '#f8fafc',
        border: '1px solid #cbd5e1',
        fontSize: '0.82rem',
        lineHeight: 1.5,
      }}
    >
      <div
        style={{
          fontWeight: 700,
          color: '#0f172a',
          marginBottom: '0.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span>{title}</span>
        <span
          style={{
            fontSize: '0.7rem',
            fontWeight: 600,
            padding: '0.12rem 0.5rem',
            borderRadius: '9999px',
            backgroundColor: '#e0f2fe',
            color: '#0369a1',
          }}
        >
          Visitor Preview
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {accounts.map((acc) => (
          <div
            key={acc.role}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              padding: '0.55rem 0.65rem',
              borderRadius: '8px',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ minWidth: 0, flex: '1 1 180px' }}>
              <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.78rem' }}>
                {acc.label}
                {acc.staffId ? ` (${acc.staffId})` : ''}
              </div>
              <div style={{ color: '#475569', overflowWrap: 'anywhere' }}>
                <strong>Email:</strong> <code>{acc.email}</code>
              </div>
              <div style={{ color: '#475569' }}>
                <strong>Password:</strong> <code>{acc.password}</code>
              </div>
            </div>

            {typeof onFill === 'function' && (
              <button
                type="button"
                onClick={() => onFill(acc.email, acc.password)}
                style={{
                  padding: '0.35rem 0.7rem',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: '1px solid var(--primary-600)',
                  backgroundColor: 'transparent',
                  color: 'var(--primary-600)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                Auto-Fill
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const DemoCredentialSummary = ({ demo }) => {
  if (!SHOW_DEMO_CREDENTIALS || !demo) return null;

  return (
    <div
      style={{
        marginTop: '0.75rem',
        marginBottom: '0.75rem',
        padding: '0.55rem 0.7rem',
        borderRadius: '8px',
        backgroundColor: '#f8fafc',
        border: '1px solid #e2e8f0',
        fontSize: '0.75rem',
        color: '#334155',
        lineHeight: 1.45,
        overflowWrap: 'anywhere',
      }}
    >
      <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.15rem' }}>
        Demo Login {demo.staffId ? `(${demo.staffId})` : ''}
      </div>
      <div>
        <strong>Email:</strong> <code>{demo.email}</code>
      </div>
      <div>
        <strong>Password:</strong> <code>{demo.password}</code>
      </div>
    </div>
  );
};

export default DemoCredentialsBox;
