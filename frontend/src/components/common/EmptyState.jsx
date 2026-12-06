import React from 'react';
import { ClipboardCheckIcon } from './Icons';

export const EmptyState = ({
  icon,
  title = 'No records found',
  description = 'There are currently no items matching this view.',
  action,
}) => {
  return (
    <div className="ms-empty-state">
      <div className="ms-empty-icon">{icon || <ClipboardCheckIcon size={22} />}</div>
      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--navy-900)', marginBottom: '0.35rem' }}>
        {title}
      </h3>
      <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', maxWidth: '460px', margin: '0 auto', lineHeight: 1.5 }}>
        {description}
      </p>
      {action && <div style={{ marginTop: '1.15rem', display: 'flex', justifyContent: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>{action}</div>}
    </div>
  );
};

export default EmptyState;

