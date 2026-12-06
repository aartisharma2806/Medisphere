import React from 'react';

const STATUS_VARIANTS = {
  // Success states
  COMPLETED: { cls: 'status-pill-success', label: 'Completed' },
  ACTIVE: { cls: 'status-pill-success', label: 'Active' },
  AVAILABLE: { cls: 'status-pill-success', label: 'Available' },
  PAID: { cls: 'status-pill-success', label: 'Paid' },
  VERIFIED: { cls: 'status-pill-success', label: 'Verified' },
  FINALIZED: { cls: 'status-pill-success', label: 'Finalized' },
  ACCEPTED: { cls: 'status-pill-success', label: 'Accepted' },
  SUCCESS: { cls: 'status-pill-success', label: 'Success' },

  // Teal / Clinical active
  IN_PROGRESS: { cls: 'status-pill-teal', label: 'In Progress' },
  IN_ANALYSIS: { cls: 'status-pill-teal', label: 'In Analysis' },
  CHECKED_IN: { cls: 'status-pill-teal', label: 'Checked In' },
  SAMPLE_COLLECTED: { cls: 'status-pill-teal', label: 'Sample Collected' },

  // Info / Scheduled
  SCHEDULED: { cls: 'status-pill-info', label: 'Scheduled' },
  CONFIRMED: { cls: 'status-pill-info', label: 'Confirmed' },
  ORDERED: { cls: 'status-pill-info', label: 'Ordered' },
  INVITED: { cls: 'status-pill-info', label: 'Invited' },
  INFO: { cls: 'status-pill-info', label: 'Info' },
  ROUTINE: { cls: 'status-pill-info', label: 'Routine' },

  // Warning / Pending
  WAITING: { cls: 'status-pill-warning', label: 'Waiting' },
  PENDING: { cls: 'status-pill-warning', label: 'Pending' },
  PENDING_SETUP: { cls: 'status-pill-warning', label: 'Pending Setup' },
  URGENT: { cls: 'status-pill-warning', label: 'Urgent' },
  WARNING: { cls: 'status-pill-warning', label: 'Warning' },

  // Danger / Critical / Cancelled
  CANCELLED: { cls: 'status-pill-danger', label: 'Cancelled' },
  REJECTED: { cls: 'status-pill-danger', label: 'Rejected' },
  STAT: { cls: 'status-pill-danger', label: 'STAT' },
  CRITICAL: { cls: 'status-pill-danger', label: 'Critical' },
  DANGER: { cls: 'status-pill-danger', label: 'Critical' },
  ABNORMAL: { cls: 'status-pill-danger', label: 'Abnormal' },
  INACTIVE: { cls: 'status-pill-neutral', label: 'Inactive' },
  NO_SHOW: { cls: 'status-pill-neutral', label: 'No Show' },
  EXPIRED: { cls: 'status-pill-neutral', label: 'Expired' },
  PAST: { cls: 'status-pill-neutral', label: 'Past' },
};

export const StatusBadge = ({ status, label, showDot = true, className = '' }) => {
  const key = String(status || '').toUpperCase().replace(/\s+/g, '_');
  const mapped = STATUS_VARIANTS[key] || {
    cls: 'status-pill-neutral',
    label: status ? String(status).replace(/_/g, ' ') : 'Unknown',
  };

  return (
    <span className={`status-pill ${mapped.cls} ${className}`.trim()}>
      {showDot && <span className="status-pill-dot" aria-hidden="true" />}
      {label || mapped.label}
    </span>
  );
};

export default StatusBadge;

