import React from 'react';
import { DEMO_CREDENTIALS, SHOW_DEMO_CREDENTIALS } from '../../config/demoCredentials';
import Button from '../common/Button';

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
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-page)',
        border: '1px solid var(--border-strong)',
        fontSize: '0.82rem',
        lineHeight: 1.5,
      }}
    >
      <div
        style={{
          fontWeight: 700,
          color: 'var(--navy-900)',
          marginBottom: '0.55rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
        }}
      >
        <span>{title}</span>
        <span className="status-pill status-pill-teal" style={{ fontSize: '0.72rem' }}>
          Visitor Preview
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {accounts.map((acc) => (
          <div
            key={acc.role}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              padding: '0.6rem 0.7rem',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ minWidth: 0, flex: '1 1 180px' }}>
              <div style={{ fontWeight: 700, color: 'var(--navy-900)', fontSize: '0.8rem' }}>
                {acc.label}
                {acc.staffId ? ` (${acc.staffId})` : ''}
              </div>
              <div style={{ color: 'var(--text-secondary)', overflowWrap: 'anywhere' }}>
                <strong>Email:</strong> <code>{acc.email}</code>
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>
                <strong>Password:</strong> <code>{acc.password}</code>
              </div>
            </div>

            {typeof onFill === 'function' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onFill(acc.email, acc.password)}
              >
                Auto-Fill
              </Button>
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
        padding: '0.6rem 0.75rem',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: 'var(--bg-page)',
        border: '1px solid var(--border-color)',
        fontSize: '0.78rem',
        color: 'var(--text-secondary)',
        lineHeight: 1.45,
        overflowWrap: 'anywhere',
      }}
    >
      <div style={{ fontWeight: 700, color: 'var(--navy-900)', marginBottom: '0.15rem' }}>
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
