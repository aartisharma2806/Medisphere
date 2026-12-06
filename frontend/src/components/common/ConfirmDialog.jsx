import React from 'react';
import Modal from './Modal';
import Button from './Button';
import { AlertTriangleIcon } from './Icons';

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  confirmText,
  cancelLabel = 'Cancel',
  variant = 'danger-solid',
  loading = false,
}) => {
  const resolvedConfirm = confirmText || confirmLabel;
  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? undefined : onClose}
      title={title}
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} size="sm" onClick={onConfirm} loading={loading}>
            {resolvedConfirm}
          </Button>
        </>
      }
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem' }}>
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: variant.includes('danger') ? 'var(--danger-bg)' : 'var(--warning-bg)',
            color: variant.includes('danger') ? 'var(--danger)' : 'var(--warning)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <AlertTriangleIcon size={20} />
        </div>
        <p style={{ margin: 0, fontSize: '0.925rem', color: 'var(--text-main)', lineHeight: 1.55 }}>
          {message}
        </p>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
