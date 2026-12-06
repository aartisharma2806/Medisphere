/**
 * MediSphere Shared Date, Currency & Identity Formatters
 */

/**
 * Returns local calendar date formatted as YYYY-MM-DD without UTC day drift.
 */
export const toLocalDateString = (date = new Date()) => {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Formats a YYYY-MM-DD string (without UTC shift) or ISO timestamp cleanly.
 */
export const formatDate = (value, options = { month: 'short', day: 'numeric', year: 'numeric' }) => {
  if (!value) return '—';
  try {
    const str = String(value);
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(str) ? new Date(`${str}T00:00:00`) : new Date(str);
    if (Number.isNaN(parsed.getTime())) return str;
    return parsed.toLocaleDateString('en-IN', options);
  } catch {
    return String(value);
  }
};

/**
 * Formats an ISO timestamp into readable time (e.g., 10:30 AM).
 */
export const formatTime = (value) => {
  if (!value) return '—';
  try {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return parsed.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return String(value);
  }
};

/**
 * Formats an ISO timestamp into readable date & time.
 */
export const formatDateTime = (value) => {
  if (!value) return '—';
  try {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return parsed.toLocaleString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(value);
  }
};

/**
 * Formats fee/invoice currency consistently across MediSphere (INR).
 */
export const formatCurrency = (amount) => {
  const num = Number(amount);
  if (Number.isNaN(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

/**
 * Safely shifts a YYYY-MM-DD date string by N days in local calendar time.
 */
export const shiftLocalDate = (dateStr, deltaDays) => {
  if (!dateStr) return toLocalDateString();
  const base = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(base.getTime())) return toLocalDateString();
  base.setDate(base.getDate() + deltaDays);
  return toLocalDateString(base);
};

