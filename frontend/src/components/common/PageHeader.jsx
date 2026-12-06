import React from 'react';

export const PageHeader = ({
  eyebrow,
  title,
  subtitle,
  badge,
  actions,
}) => {
  return (
    <div className="ms-page-header">
      <div>
        {(eyebrow || badge) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
            {eyebrow && <span className="ms-eyebrow" style={{ marginBottom: 0 }}>{eyebrow}</span>}
            {badge}
          </div>
        )}
        <h1 className="ms-page-title">{title}</h1>
        {subtitle && <p className="ms-page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="ms-page-actions">{actions}</div>}
    </div>
  );
};

export default PageHeader;

