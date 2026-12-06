import React from 'react';
import Button from './Button';
import { AlertTriangleIcon, RefreshIcon } from './Icons';

export const ErrorState = ({
  title = 'Unable to load workspace data',
  message = 'A network or server error occurred while fetching records.',
  onRetry,
  retryLabel = 'Retry',
}) => {
  return (
    <div
      role="alert"
      className="card"
      style={{
        borderColor: 'var(--danger-border)',
        backgroundColor: '#FFFDFD',
        padding: '1.5rem',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '1rem',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem', flex: 1 }}>
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <AlertTriangleIcon size={20} />
        </div>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--danger)', marginBottom: '0.25rem' }}>
            {title}
          </h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0 }}>{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshIcon size={15} />
          {retryLabel}
        </Button>
      )}
    </div>
  );
};

export default ErrorState;

