import React from 'react';
import { CloseIcon } from './Icons';

export const ToastBanner = ({ type = 'info', title, message, onDismiss, onClose }) => {
  if (!message && !title) return null;

  const dismissHandler = onDismiss || onClose;
  const alertClass =
    type === 'success'
      ? 'alert-success'
      : type === 'error'
      ? 'alert-error'
      : type === 'warning'
      ? 'alert-warning'
      : 'alert-info';

  return (
    <div className={`alert ${alertClass}`} role={type === 'error' ? 'alert' : 'status'}>
      <div className="alert-content">
        {title && <div style={{ fontWeight: 700, marginBottom: message ? '0.15rem' : 0 }}>{title}</div>}
        {message && <div>{message}</div>}
      </div>
      {dismissHandler && (
        <button
          type="button"
          onClick={dismissHandler}
          aria-label="Dismiss notification"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'currentColor',
            cursor: 'pointer',
            padding: '0.15rem',
            display: 'inline-flex',
            alignItems: 'center',
            opacity: 0.8,
          }}
        >
          <CloseIcon size={16} />
        </button>
      )}
    </div>
  );
};

export default ToastBanner;
