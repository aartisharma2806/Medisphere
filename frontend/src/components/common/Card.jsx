import React from 'react';

export const Card = ({
  title,
  subtitle,
  children,
  className = '',
  headerAction,
  footer,
  interactive = false,
  noPadding = false,
  style,
}) => {
  return (
    <div
      className={`card ${interactive ? 'card-interactive' : ''} ${className}`.trim()}
      style={noPadding ? { padding: 0, overflow: 'hidden', ...style } : style}
    >
      {(title || subtitle || headerAction) && (
        <div
          className="card-header"
          style={noPadding ? { padding: '1.15rem 1.35rem', marginBottom: 0 } : undefined}
        >
          <div>
            {title && <h3 className="card-title">{title}</h3>}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}
      <div className="card-body" style={noPadding ? { padding: 0 } : undefined}>
        {children}
      </div>
      {footer && (
        <div
          className="card-footer"
          style={noPadding ? { padding: '1rem 1.35rem' } : undefined}
        >
          {footer}
        </div>
      )}
    </div>
  );
};

export default Card;
