import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import patientService from '../../services/patientService';

const PAGE_SIZE = 6;

const getApiErrorMessage = (err, fallback) => {
  if (!err?.response) {
    return 'Network error: Unable to reach the MediSphere server. Please verify your connection and retry.';
  }
  if (err.response.status === 401) {
    return 'Your authentication session has expired. Please sign in again.';
  }
  return err.response?.data?.message || fallback;
};

export const PatientAppointmentsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('ALL'); // 'ALL', 'UPCOMING', 'COMPLETED', 'CANCELLED'
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [currentPage, setCurrentPage] = useState(1);
  const [actionBanner, setActionBanner] = useState(null);

  // Appointment Details Modal state
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);

  // Reschedule Modal state
  const todayStr = new Date().toISOString().split('T')[0];
  const [rescheduleAppt, setRescheduleAppt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(todayStr);
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [rescheduleSelectedSlot, setRescheduleSelectedSlot] = useState('');
  const [rescheduleSlotsLoading, setRescheduleSlotsLoading] = useState(false);
  const [rescheduleSlotsError, setRescheduleSlotsError] = useState(null);
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleSubmitting, setRescheduleSubmitting] = useState(false);
  const [rescheduleError, setRescheduleError] = useState(null);

  // Cancel Modal state
  const [cancelAppt, setCancelAppt] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState(null);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await patientService.getAppointments();
      setAppointments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load patient appointments:', err);
      setError(getApiErrorMessage(err, 'Unable to load appointment records. Please retry.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Keep search input synchronized if user searches from PatientHeader
  useEffect(() => {
    const paramSearch = searchParams.get('search') || '';
    if (paramSearch !== searchQuery) {
      setSearchQuery(paramSearch);
      setCurrentPage(1);
    }
  }, [searchParams]);

  const formatDate = (isoString) => {
    if (!isoString) return '—';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return isoString;
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return '—';
    try {
      return new Date(isoString).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return isoString;
    }
  };

  const formatDateTime = (isoString) => {
    if (!isoString) return '—';
    return `${formatDate(isoString)} • ${formatTime(isoString)}`;
  };

  const getStatusBadge = (status) => {
    const s = (status || '').toUpperCase();
    if (s === 'COMPLETED') {
      return { bg: '#dcfce7', color: '#166534', border: '#bbf7d0', label: 'Completed' };
    }
    if (s === 'CONFIRMED') {
      return { bg: '#dbeafe', color: '#1e40af', border: '#bfdbfe', label: 'Confirmed' };
    }
    if (s === 'SCHEDULED') {
      return { bg: 'rgba(13, 148, 136, 0.1)', color: '#0d9488', border: '#99f6e4', label: 'Scheduled' };
    }
    if (s === 'CHECKED_IN' || s === 'WAITING') {
      return { bg: '#fef3c7', color: '#92400e', border: '#fde68a', label: s === 'CHECKED_IN' ? 'Checked In' : 'Waiting' };
    }
    if (s === 'IN_PROGRESS') {
      return { bg: '#ede9fe', color: '#5b21b6', border: '#ddd6fe', label: 'In Progress' };
    }
    if (s === 'CANCELLED') {
      return { bg: '#fee2e2', color: '#991b1b', border: '#fecaca', label: 'Cancelled' };
    }
    if (s === 'NO_SHOW') {
      return { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca', label: 'No Show' };
    }
    return { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', label: s || 'Unknown' };
  };

  // Match backend hospital policy: only non-past SCHEDULED or CONFIRMED appointments may be modified by patients
  const canModifyAppointment = (appt) => {
    if (!appt) return false;
    const status = (appt.status || '').toUpperCase();
    if (!['SCHEDULED', 'CONFIRMED'].includes(status)) {
      return false;
    }
    if (!appt.scheduledStartTime) return false;
    return new Date(appt.scheduledStartTime).getTime() >= Date.now();
  };

  const isUpcomingAppointment = (appt) => {
    if (!appt?.scheduledStartTime) return false;
    const status = (appt.status || '').toUpperCase();
    return new Date(appt.scheduledStartTime).getTime() >= Date.now()
      && status !== 'CANCELLED'
      && status !== 'COMPLETED'
      && status !== 'NO_SHOW';
  };

  const summary = useMemo(() => {
    const total = appointments.length;
    const upcoming = appointments.filter(isUpcomingAppointment).length;
    const completed = appointments.filter((a) => (a.status || '').toUpperCase() === 'COMPLETED').length;
    const cancelled = appointments.filter((a) => (a.status || '').toUpperCase() === 'CANCELLED').length;
    return { total, upcoming, completed, cancelled };
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appointments.filter((appt) => {
      const status = (appt.status || '').toUpperCase();
      if (filter === 'UPCOMING' && !isUpcomingAppointment(appt)) return false;
      if (filter === 'COMPLETED' && status !== 'COMPLETED') return false;
      if (filter === 'CANCELLED' && status !== 'CANCELLED') return false;

      if (q) {
        const hay = [
          appt.appointmentNumber,
          appt.doctorName,
          appt.doctorSpecialization,
          appt.reasonForVisit,
          appt.status,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [appointments, filter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredAppointments.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedAppointments = filteredAppointments.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // View Appointment Details
  const handleViewDetails = async (appt) => {
    setDetailsModalOpen(true);
    setSelectedAppt(appt);
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const fresh = await patientService.getAppointmentDetails(appt.id);
      if (fresh) {
        setSelectedAppt(fresh);
      }
    } catch (err) {
      console.error('Failed to load appointment details:', err);
      setDetailsError(getApiErrorMessage(err, 'Could not refresh appointment details from the server.'));
    } finally {
      setDetailsLoading(false);
    }
  };

  // Load real-time slots for Reschedule Modal
  const loadRescheduleSlots = useCallback(async (doctorId, dateStr) => {
    if (!doctorId || !dateStr) return;
    setRescheduleSlotsLoading(true);
    setRescheduleSlotsError(null);
    setRescheduleSelectedSlot('');
    try {
      const data = await patientService.getDoctorSlots(doctorId, dateStr);
      if (data?.isDoctorAvailable === false) {
        setRescheduleSlots([]);
        setRescheduleSlotsError('This physician is currently marked unavailable or on leave.');
      } else if (data?.availableSlots?.length > 0) {
        setRescheduleSlots(data.availableSlots);
      } else {
        setRescheduleSlots([]);
        setRescheduleSlotsError('No available 30-minute consultation slots for this date. Please try another date.');
      }
    } catch (err) {
      console.error('Failed to load doctor slots for rescheduling:', err);
      setRescheduleSlots([]);
      setRescheduleSlotsError(getApiErrorMessage(err, 'Unable to load available time slots.'));
    } finally {
      setRescheduleSlotsLoading(false);
    }
  }, []);

  const openRescheduleModal = (appt) => {
    setDetailsModalOpen(false);
    const defaultDate = appt.scheduledStartTime
      ? new Date(appt.scheduledStartTime).toISOString().split('T')[0]
      : todayStr;
    const minValidDate = defaultDate < todayStr ? todayStr : defaultDate;
    setRescheduleAppt(appt);
    setRescheduleDate(minValidDate);
    setRescheduleReason('');
    setRescheduleError(null);
    loadRescheduleSlots(appt.doctorId, minValidDate);
  };

  const handleRescheduleDateChange = (newDate) => {
    setRescheduleDate(newDate);
    if (rescheduleAppt?.doctorId) {
      loadRescheduleSlots(rescheduleAppt.doctorId, newDate);
    }
  };

  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleAppt || !rescheduleDate || !rescheduleSelectedSlot) {
      setRescheduleError('Please select a new date and open time slot.');
      return;
    }

    setRescheduleSubmitting(true);
    setRescheduleError(null);
    try {
      const updated = await patientService.rescheduleAppointment(rescheduleAppt.id, {
        appointmentDate: rescheduleDate,
        appointmentTime: rescheduleSelectedSlot,
        reason: rescheduleReason.trim() || undefined,
      });
      setRescheduleAppt(null);
      setActionBanner({
        type: 'success',
        message: `Appointment #${updated?.appointmentNumber || rescheduleAppt.appointmentNumber} rescheduled to ${rescheduleDate} at ${rescheduleSelectedSlot}. Reception and your doctor's schedule have been updated.`,
      });
      await fetchAppointments();
    } catch (err) {
      console.error('Reschedule failed:', err);
      setRescheduleError(getApiErrorMessage(err, 'Could not reschedule appointment. Please select another open slot.'));
      if (rescheduleAppt?.doctorId) {
        loadRescheduleSlots(rescheduleAppt.doctorId, rescheduleDate);
      }
    } finally {
      setRescheduleSubmitting(false);
    }
  };

  // Cancel Appointment Modal
  const openCancelModal = (appt) => {
    setDetailsModalOpen(false);
    setCancelAppt(appt);
    setCancelReason('');
    setCancelError(null);
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelAppt) return;
    if (!cancelReason.trim()) {
      setCancelError('Please provide a reason for cancelling this consultation.');
      return;
    }
    setCancelSubmitting(true);
    setCancelError(null);
    try {
      const cancelled = await patientService.cancelAppointment(cancelAppt.id, {
        reason: cancelReason.trim(),
      });
      setCancelAppt(null);
      setActionBanner({
        type: 'success',
        message: `Appointment #${cancelled?.appointmentNumber || cancelAppt.appointmentNumber} has been cancelled and the consultation slot has been released.`,
      });
      await fetchAppointments();
    } catch (err) {
      console.error('Cancel failed:', err);
      setCancelError(getApiErrorMessage(err, 'Unable to cancel this appointment.'));
    } finally {
      setCancelSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#0d9488',
              backgroundColor: 'rgba(13, 148, 136, 0.1)',
              padding: '0.2rem 0.55rem',
              borderRadius: '4px',
              marginBottom: '0.35rem',
            }}
          >
            Consultations
          </span>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            My Appointments
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            View visit details, reschedule upcoming consultations, or cancel eligible bookings.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={fetchAppointments}
            style={{
              padding: '0.55rem 1rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ↻ Refresh
          </button>
          <Link
            to="/patient/book-appointment"
            style={{
              padding: '0.55rem 1.25rem',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 600,
              textDecoration: 'none',
              boxShadow: '0 2px 4px rgba(13, 148, 136, 0.25)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            + Book Consultation
          </Link>
        </div>
      </div>

      {/* Feedback Banner */}
      {actionBanner && (
        <div
          role="status"
          style={{
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: '10px',
            padding: '0.85rem 1.15rem',
            marginBottom: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            color: '#166534',
            fontSize: '0.875rem',
          }}
        >
          <span><strong>Success:</strong> {actionBanner.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setActionBanner(null)}
            style={{ background: 'none', border: 'none', color: '#166534', cursor: 'pointer', fontWeight: 700, fontSize: '1rem' }}
          >
            ×
          </button>
        </div>
      )}

      {/* A. Summary Cards (Real Backend Data) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        {[
          { label: 'Total Appointments', value: summary.total, accent: '#0f172a', sub: 'All recorded visits' },
          { label: 'Upcoming', value: summary.upcoming, accent: '#0d9488', sub: 'Active scheduled visits' },
          { label: 'Completed', value: summary.completed, accent: '#15803d', sub: 'Finished consultations' },
          { label: 'Cancelled', value: summary.cancelled, accent: '#dc2626', sub: 'Cancelled visits' },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              padding: '1.15rem 1.25rem',
              boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
            }}
          >
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {card.label}
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: card.accent, margin: '0.3rem 0 0.2rem', lineHeight: 1.1 }}>
              {loading ? '—' : card.value}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{card.sub}</div>
          </div>
        ))}
      </div>

      {/* B. Filters & Search Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1rem 1.25rem',
          marginBottom: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {[
            { key: 'ALL', label: `All (${summary.total})` },
            { key: 'UPCOMING', label: `Upcoming (${summary.upcoming})` },
            { key: 'COMPLETED', label: `Completed (${summary.completed})` },
            { key: 'CANCELLED', label: `Cancelled (${summary.cancelled})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setFilter(tab.key);
                setCurrentPage(1);
              }}
              style={{
                padding: '0.45rem 0.95rem',
                borderRadius: '8px',
                border: '1px solid',
                borderColor: filter === tab.key ? '#0d9488' : '#e2e8f0',
                backgroundColor: filter === tab.key ? '#0d9488' : '#f8fafc',
                color: filter === tab.key ? '#ffffff' : '#475569',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ flex: '1 1 250px', maxWidth: '340px' }}>
          <label htmlFor="appointment-search" style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
            Search appointments
          </label>
          <input
            id="appointment-search"
            type="text"
            placeholder="Search ID, doctor, specialization..."
            value={searchQuery}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              setCurrentPage(1);
              if (!val && searchParams.has('search')) {
                setSearchParams({});
              }
            }}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              color: '#0f172a',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {/* C. Appointment List */}
      {loading ? (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '3rem 1rem', textAlign: 'center', color: '#64748b' }}>
          Loading your verified appointment records...
        </div>
      ) : error ? (
        <div
          style={{
            backgroundColor: '#fff1f2',
            border: '1px solid #fecdd3',
            borderRadius: '12px',
            padding: '1.75rem',
            textAlign: 'center',
            color: '#be123c',
          }}
        >
          <p style={{ margin: '0 0 0.85rem', fontWeight: 600 }}>{error}</p>
          <button
            type="button"
            onClick={fetchAppointments}
            style={{
              padding: '0.5rem 1.15rem',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            Retry Connection
          </button>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '3rem 1.5rem',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.35rem' }}>
            No appointments found
          </h3>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: '0 0 1.25rem' }}>
            {filter === 'ALL' && !searchQuery
              ? 'You do not have any registered consultations yet.'
              : 'No appointments match your active filter or search criteria.'}
          </p>
          <Link
            to="/patient/book-appointment"
            style={{
              display: 'inline-block',
              padding: '0.55rem 1.25rem',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Book New Appointment →
          </Link>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {paginatedAppointments.map((appt) => {
              const badge = getStatusBadge(appt.status);
              const mutable = canModifyAppointment(appt);
              return (
                <div
                  key={appt.id}
                  onClick={() => handleViewDetails(appt)}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    padding: '1.25rem 1.5rem',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    cursor: 'pointer',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', minWidth: '240px', flex: '1 1 320px' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(13, 148, 136, 0.1)',
                        color: '#0d9488',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '0.95rem',
                        flexShrink: 0,
                      }}
                    >
                      Dr
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            fontFamily: 'monospace',
                            backgroundColor: '#f1f5f9',
                            color: '#0f172a',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '4px',
                          }}
                        >
                          #{appt.appointmentNumber}
                        </span>
                        <span style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                          {appt.doctorName || 'Doctor'}
                        </span>
                        <span style={{ fontSize: '0.8rem', color: '#0d9488', fontWeight: 600 }}>
                          • {appt.doctorSpecialization || 'General Medicine'}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.825rem', color: '#475569', marginTop: '0.35rem' }}>
                        {appt.reasonForVisit || 'General Clinical Consultation'}
                      </div>

                      {appt.createdAt && (
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem' }}>
                          Booked on {formatDate(appt.createdAt)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
                    <div style={{ textAlign: 'left', minWidth: '150px' }}>
                      <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a' }}>
                        {formatDate(appt.scheduledStartTime)}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#0d9488', fontWeight: 600 }}>
                        {formatTime(appt.scheduledStartTime)}
                        {appt.scheduledEndTime ? ` – ${formatTime(appt.scheduledEndTime)}` : ''}
                      </div>
                    </div>

                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '0.25rem 0.65rem',
                        borderRadius: '6px',
                        backgroundColor: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                      }}
                    >
                      {badge.label}
                    </span>

                    {/* Action Buttons */}
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleViewDetails(appt)}
                        style={{
                          padding: '0.42rem 0.75rem',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#ffffff',
                          color: '#334155',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        View Details
                      </button>

                      {mutable && (
                        <>
                          <button
                            type="button"
                            onClick={() => openRescheduleModal(appt)}
                            style={{
                              padding: '0.42rem 0.75rem',
                              borderRadius: '6px',
                              border: '1px solid #0d9488',
                              backgroundColor: 'rgba(13, 148, 136, 0.08)',
                              color: '#0f766e',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => openCancelModal(appt)}
                            style={{
                              padding: '0.42rem 0.75rem',
                              borderRadius: '6px',
                              border: '1px solid #fecaca',
                              backgroundColor: '#fef2f2',
                              color: '#dc2626',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '1.25rem',
                padding: '0.75rem 1rem',
                backgroundColor: '#ffffff',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                fontSize: '0.85rem',
                color: '#475569',
              }}
            >
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredAppointments.length)} of {filteredAppointments.length}
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: safePage <= 1 ? '#f8fafc' : '#ffffff',
                    color: safePage <= 1 ? '#94a3b8' : '#0f172a',
                    cursor: safePage <= 1 ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                  }}
                >
                  ← Previous
                </button>
                <span style={{ alignSelf: 'center', fontWeight: 600 }}>
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: safePage >= totalPages ? '#f8fafc' : '#ffffff',
                    color: safePage >= totalPages ? '#94a3b8' : '#0f172a',
                    cursor: safePage >= totalPages ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* D. Appointment Details Modal */}
      {detailsModalOpen && selectedAppt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="details-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '560px',
              padding: '1.75rem',
              boxShadow: '0 20px 30px rgba(0,0,0,0.16)',
              border: '1px solid #e2e8f0',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase' }}>
                  Consultation Record
                </div>
                <h2 id="details-modal-title" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0.2rem 0 0' }}>
                  Appointment #{selectedAppt.appointmentNumber}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close details modal"
                onClick={() => setDetailsModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.35rem', color: '#64748b', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>

            {detailsLoading && (
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.75rem' }}>
                Verifying latest appointment details...
              </div>
            )}
            {detailsError && (
              <div style={{ padding: '0.65rem 0.85rem', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', color: '#92400e', fontSize: '0.8rem', marginBottom: '1rem' }}>
                {detailsError}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Attending Doctor</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>{selectedAppt.doctorName || 'Doctor'}</div>
                <div style={{ fontSize: '0.8rem', color: '#0d9488', fontWeight: 600 }}>{selectedAppt.doctorSpecialization || 'General Medicine'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Status</div>
                <div style={{ marginTop: '0.25rem' }}>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      padding: '0.22rem 0.65rem',
                      borderRadius: '6px',
                      backgroundColor: getStatusBadge(selectedAppt.status).bg,
                      color: getStatusBadge(selectedAppt.status).color,
                      border: `1px solid ${getStatusBadge(selectedAppt.status).border}`,
                    }}
                  >
                    {getStatusBadge(selectedAppt.status).label}
                  </span>
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Scheduled Date</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a', marginTop: '0.15rem' }}>{formatDate(selectedAppt.scheduledStartTime)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Time Window</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0d9488', marginTop: '0.15rem' }}>
                  {formatTime(selectedAppt.scheduledStartTime)}
                  {selectedAppt.scheduledEndTime ? ` – ${formatTime(selectedAppt.scheduledEndTime)}` : ''}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                  Reason for Visit & Booking Notes
                </div>
                <div style={{ color: '#1e293b', backgroundColor: '#ffffff', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', lineHeight: 1.5 }}>
                  {selectedAppt.reasonForVisit || 'No visit notes recorded.'}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', color: '#64748b', fontSize: '0.8rem' }}>
                <span><strong>Booking Created:</strong> {selectedAppt.createdAt ? formatDateTime(selectedAppt.createdAt) : 'Not recorded'}</span>
                {selectedAppt.patientCode && <span><strong>Patient Code:</strong> {selectedAppt.patientCode}</span>}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
              {!canModifyAppointment(selectedAppt) ? (
                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  {['CHECKED_IN', 'WAITING', 'IN_PROGRESS'].includes((selectedAppt.status || '').toUpperCase())
                    ? 'In-clinic visit status cannot be modified online. Please contact reception.'
                    : 'Only upcoming Scheduled or Confirmed appointments can be rescheduled or cancelled.'}
                </span>
              ) : (
                <span />
              )}
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginLeft: 'auto' }}>
                {canModifyAppointment(selectedAppt) && (
                  <>
                  <button
                    type="button"
                    onClick={() => openCancelModal(selectedAppt)}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid #fecaca',
                      backgroundColor: '#fef2f2',
                      color: '#dc2626',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel Appointment
                  </button>
                  <button
                    type="button"
                    onClick={() => openRescheduleModal(selectedAppt)}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#0d9488',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Reschedule
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#f8fafc',
                  color: '#334155',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* E. Reschedule Appointment Modal */}
      {rescheduleAppt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reschedule-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '580px',
              padding: '1.75rem',
              boxShadow: '0 20px 30px rgba(0,0,0,0.16)',
              border: '1px solid #e2e8f0',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h2 id="reschedule-modal-title" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Reschedule Appointment
                </h2>
                <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '0.2rem' }}>
                  #{rescheduleAppt.appointmentNumber} • {rescheduleAppt.doctorName} ({rescheduleAppt.doctorSpecialization})
                </div>
              </div>
              <button
                type="button"
                aria-label="Close reschedule modal"
                onClick={() => setRescheduleAppt(null)}
                disabled={rescheduleSubmitting}
                style={{ background: 'none', border: 'none', fontSize: '1.35rem', color: '#64748b', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>

            {rescheduleError && (
              <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '8px', color: '#be123c', fontSize: '0.85rem', marginBottom: '1rem' }}>
                {rescheduleError}
              </div>
            )}

            <form onSubmit={handleConfirmReschedule}>
              <div style={{ marginBottom: '1.15rem' }}>
                <label htmlFor="reschedule-date-input" style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Select New Date
                </label>
                <input
                  id="reschedule-date-input"
                  type="date"
                  min={todayStr}
                  value={rescheduleDate}
                  onChange={(e) => handleRescheduleDateChange(e.target.value)}
                  required
                  disabled={rescheduleSubmitting}
                  style={{
                    width: '100%',
                    maxWidth: '260px',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem',
                    color: '#0f172a',
                  }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.825rem', fontWeight: 700, color: '#334155' }}>
                    Available 30-Minute Slots
                  </span>
                  <button
                    type="button"
                    onClick={() => loadRescheduleSlots(rescheduleAppt.doctorId, rescheduleDate)}
                    disabled={rescheduleSlotsLoading}
                    style={{ background: 'none', border: 'none', color: '#0d9488', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    ↻ Refresh Slots
                  </button>
                </div>

                {rescheduleSlotsLoading ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                    Checking doctor availability...
                  </div>
                ) : rescheduleSlotsError ? (
                  <div style={{ padding: '0.85rem 1rem', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', color: '#92400e', fontSize: '0.825rem' }}>
                    {rescheduleSlotsError}
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(115px, 1fr))', gap: '0.6rem' }}>
                    {rescheduleSlots.map((slot) => {
                      const active = rescheduleSelectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setRescheduleSelectedSlot(slot)}
                          style={{
                            padding: '0.55rem 0.45rem',
                            borderRadius: '8px',
                            border: '1px solid',
                            borderColor: active ? '#0d9488' : '#e2e8f0',
                            backgroundColor: active ? '#0d9488' : '#f8fafc',
                            color: active ? '#ffffff' : '#0f172a',
                            fontWeight: 600,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                          }}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="reschedule-reason" style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Reason for Rescheduling (Optional)
                </label>
                <input
                  id="reschedule-reason"
                  type="text"
                  placeholder="e.g. Schedule conflict, prefer afternoon window"
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  disabled={rescheduleSubmitting}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setRescheduleAppt(null)}
                  disabled={rescheduleSubmitting}
                  style={{
                    padding: '0.55rem 1.15rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#f8fafc',
                    color: '#334155',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rescheduleSubmitting || !rescheduleSelectedSlot}
                  style={{
                    padding: '0.55rem 1.25rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: rescheduleSelectedSlot ? '#0d9488' : '#cbd5e1',
                    color: '#ffffff',
                    fontWeight: 600,
                    cursor: rescheduleSelectedSlot && !rescheduleSubmitting ? 'pointer' : 'not-allowed',
                  }}
                >
                  {rescheduleSubmitting ? 'Updating Schedule...' : 'Confirm Reschedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* F. Cancel Confirmation Modal */}
      {cancelAppt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '480px',
              padding: '1.75rem',
              boxShadow: '0 20px 30px rgba(0,0,0,0.16)',
              border: '1px solid #fecaca',
            }}
          >
            <h2 id="cancel-modal-title" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#dc2626', margin: '0 0 0.5rem' }}>
              Cancel Consultation?
            </h2>
            <p style={{ color: '#475569', fontSize: '0.875rem', lineHeight: 1.5, margin: '0 0 1rem' }}>
              Are you sure you want to cancel appointment <strong>#{cancelAppt.appointmentNumber}</strong> with <strong>{cancelAppt.doctorName}</strong> scheduled for <strong>{formatDateTime(cancelAppt.scheduledStartTime)}</strong>? This will release the slot for other patients.
            </p>

            {cancelError && (
              <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '8px', color: '#be123c', fontSize: '0.85rem', marginBottom: '1rem' }}>
                {cancelError}
              </div>
            )}

            <form onSubmit={handleConfirmCancel}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label htmlFor="cancel-reason" style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Cancellation Reason <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem' }}>
                  {['Schedule conflict', 'Travel plans changed', 'Feeling better', 'Prefer another date/time'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={cancelSubmitting}
                      onClick={() => setCancelReason(preset)}
                      style={{
                        padding: '0.25rem 0.6rem',
                        borderRadius: '9999px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: cancelReason === preset ? '#fee2e2' : '#f8fafc',
                        color: cancelReason === preset ? '#991b1b' : '#475569',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  id="cancel-reason"
                  rows={3}
                  required
                  maxLength={300}
                  placeholder="e.g. Unable to attend on selected date"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  disabled={cancelSubmitting}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setCancelAppt(null)}
                  disabled={cancelSubmitting}
                  style={{
                    padding: '0.55rem 1.15rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#f8fafc',
                    color: '#334155',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Keep Appointment
                </button>
                <button
                  type="submit"
                  disabled={cancelSubmitting}
                  style={{
                    padding: '0.55rem 1.25rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    fontWeight: 600,
                    cursor: cancelSubmitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  {cancelSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientAppointmentsPage;
