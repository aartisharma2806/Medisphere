import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import patientService from '../../services/patientService';
import { formatDate, formatTime, toLocalDateString } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ToastBanner from '../../components/common/ToastBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { CalendarIcon, CalendarPlusIcon, CheckCircleIcon, ClockIcon, RefreshIcon } from '../../components/common/Icons';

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
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [currentPage, setCurrentPage] = useState(1);
  const [actionBanner, setActionBanner] = useState(null);

  // Details Modal
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);

  // Reschedule Modal
  const todayStr = toLocalDateString();
  const [rescheduleAppt, setRescheduleAppt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(todayStr);
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [rescheduleSelectedSlot, setRescheduleSelectedSlot] = useState('');
  const [rescheduleSlotsLoading, setRescheduleSlotsLoading] = useState(false);
  const [rescheduleSlotsError, setRescheduleSlotsError] = useState(null);
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleSubmitting, setRescheduleSubmitting] = useState(false);
  const [rescheduleError, setRescheduleError] = useState(null);

  // Cancel Modal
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

  const urlSearchParam = searchParams.get('search') || '';
  useEffect(() => {
    setSearchQuery(urlSearchParam);
    setCurrentPage(1);
  }, [urlSearchParam]);

  const canModifyAppointment = (appt) => {
    if (!appt?.scheduledStartTime) return false;
    const status = (appt.status || '').toUpperCase();
    if (!['SCHEDULED', 'CONFIRMED'].includes(status)) return false;
    return new Date(appt.scheduledStartTime).getTime() >= Date.now();
  };

  const isUpcomingAppointment = (appt) => {
    if (!appt?.scheduledStartTime) return false;
    const status = (appt.status || '').toUpperCase();
    return (
      new Date(appt.scheduledStartTime).getTime() >= Date.now() &&
      status !== 'CANCELLED' &&
      status !== 'COMPLETED' &&
      status !== 'NO_SHOW'
    );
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
        const hay = [appt.appointmentNumber, appt.doctorName, appt.doctorSpecialization, appt.reasonForVisit, appt.status]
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

  const handleViewDetails = async (appt) => {
    setDetailsModalOpen(true);
    setSelectedAppt(appt);
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const fresh = await patientService.getAppointmentDetails(appt.id);
      if (fresh) setSelectedAppt(fresh);
    } catch (err) {
      setDetailsError(getApiErrorMessage(err, 'Could not refresh appointment details from the server.'));
    } finally {
      setDetailsLoading(false);
    }
  };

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
        setRescheduleSlotsError('No available 30-minute consultation slots for this date. Try another date.');
      }
    } catch (err) {
      setRescheduleSlots([]);
      setRescheduleSlotsError(getApiErrorMessage(err, 'Unable to load available time slots.'));
    } finally {
      setRescheduleSlotsLoading(false);
    }
  }, []);

  const openRescheduleModal = (appt) => {
    setDetailsModalOpen(false);
    const defaultDate = appt.scheduledStartTime ? toLocalDateString(appt.scheduledStartTime) : todayStr;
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
        message: `Appointment #${updated?.appointmentNumber || rescheduleAppt.appointmentNumber} rescheduled to ${rescheduleDate} at ${rescheduleSelectedSlot}.`,
      });
      await fetchAppointments();
    } catch (err) {
      setRescheduleError(getApiErrorMessage(err, 'Could not reschedule appointment. Please select another slot.'));
      if (rescheduleAppt?.doctorId) loadRescheduleSlots(rescheduleAppt.doctorId, rescheduleDate);
    } finally {
      setRescheduleSubmitting(false);
    }
  };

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
      const cancelled = await patientService.cancelAppointment(cancelAppt.id, { reason: cancelReason.trim() });
      setCancelAppt(null);
      setActionBanner({
        type: 'success',
        message: `Appointment #${cancelled?.appointmentNumber || cancelAppt.appointmentNumber} has been cancelled and the slot released.`,
      });
      await fetchAppointments();
    } catch (err) {
      setCancelError(getApiErrorMessage(err, 'Unable to cancel this appointment.'));
    } finally {
      setCancelSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Consultations"
        title="My Appointments"
        subtitle="Inspect visit details, reschedule eligible slots, or cancel consultations cleanly."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={fetchAppointments}>
              <RefreshIcon size={15} />
              Refresh
            </Button>
            <Link to="/patient/book-appointment" className="btn btn-primary btn-sm">
              <CalendarPlusIcon size={15} />
              Book Consultation
            </Link>
          </>
        }
      />

      {actionBanner && (
        <ToastBanner
          type={actionBanner.type}
          message={actionBanner.message}
          onDismiss={() => setActionBanner(null)}
        />
      )}

      {/* Summary KPIs */}
      <div className="ms-kpi-grid">
        <StatCard label="Total Appointments" value={summary.total} tone="navy" icon={<CalendarIcon />} />
        <StatCard label="Upcoming" value={summary.upcoming} tone="teal" icon={<ClockIcon />} />
        <StatCard label="Completed" value={summary.completed} tone="success" icon={<CheckCircleIcon />} />
        <StatCard label="Cancelled" value={summary.cancelled} tone="danger" icon={<CalendarIcon />} />
      </div>

      {/* Filter & Search */}
      <div className="filter-bar">
        <div className="ms-tabs" role="tablist" aria-label="Filter appointments by status">
          {[
            { key: 'ALL', label: 'All', count: summary.total },
            { key: 'UPCOMING', label: 'Upcoming', count: summary.upcoming },
            { key: 'COMPLETED', label: 'Completed', count: summary.completed },
            { key: 'CANCELLED', label: 'Cancelled', count: summary.cancelled },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={filter === tab.key}
              onClick={() => {
                setFilter(tab.key);
                setCurrentPage(1);
              }}
              className={`ms-tab ${filter === tab.key ? 'is-active' : ''}`.trim()}
            >
              <span>{tab.label}</span>
              <span className="ms-tab-count">{tab.count}</span>
            </button>
          ))}
        </div>

        <div style={{ flex: '1 1 240px', maxWidth: '340px' }}>
          <label htmlFor="appt-search-input" className="form-label" style={{ position: 'absolute', left: '-9999px' }}>
            Search appointments
          </label>
          <input
            id="appt-search-input"
            type="search"
            className="form-input"
            placeholder="Search doctor, specialization, ref #..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSpinner message="Loading your appointment records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchAppointments} />
      ) : paginatedAppointments.length === 0 ? (
        <EmptyState
          title="No appointments found"
          description={
            searchQuery || filter !== 'ALL'
              ? 'No consultations matched your active filter or search term.'
              : 'You have not scheduled any clinical consultations yet.'
          }
          action={
            searchQuery || filter !== 'ALL' ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter('ALL');
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
              >
                Clear Filters
              </Button>
            ) : (
              <Link to="/patient/book-appointment" className="btn btn-primary btn-sm">
                Book Your First Consultation
              </Link>
            )
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {paginatedAppointments.map((appt) => {
            const modifiable = canModifyAppointment(appt);
            return (
              <Card key={appt.id} interactive>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--navy-900)',
                          padding: '0.18rem 0.5rem',
                          borderRadius: '4px',
                        }}
                      >
                        #{appt.appointmentNumber || 'APPT'}
                      </span>
                      <StatusBadge status={appt.status} />
                    </div>
                    <h3 style={{ fontSize: '1.075rem', margin: '0 0 0.2rem' }}>{appt.doctorName || 'Attending Physician'}</h3>
                    <div style={{ fontSize: '0.85rem', color: 'var(--primary-700)', fontWeight: 600 }}>
                      {appt.doctorSpecialization || 'General Medicine'}
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.45rem' }}>
                      <strong>Schedule:</strong> {formatDate(appt.scheduledStartTime)} • {formatTime(appt.scheduledStartTime)}
                    </div>
                    {appt.reasonForVisit && (
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                        Reason: {appt.reasonForVisit}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <Button variant="outline" size="sm" onClick={() => handleViewDetails(appt)}>
                      View Details
                    </Button>
                    {modifiable && (
                      <>
                        <Button variant="primary" size="sm" onClick={() => openRescheduleModal(appt)}>
                          Reschedule
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => openCancelModal(appt)}>
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Page {safePage} of {totalPages} ({filteredAppointments.length} total)
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setCurrentPage((p) => p - 1)}>
                  ← Previous
                </Button>
                <Button variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setCurrentPage((p) => p + 1)}>
                  Next →
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Details Modal */}
      <Modal
        isOpen={detailsModalOpen && Boolean(selectedAppt)}
        onClose={() => setDetailsModalOpen(false)}
        title={`Appointment #${selectedAppt?.appointmentNumber || ''}`}
        subtitle={`${selectedAppt?.doctorName || ''} • ${selectedAppt?.doctorSpecialization || 'Consultation'}`}
        footer={
          <>
            {canModifyAppointment(selectedAppt) && (
              <>
                <Button variant="primary" size="sm" onClick={() => openRescheduleModal(selectedAppt)}>
                  Reschedule
                </Button>
                <Button variant="danger" size="sm" onClick={() => openCancelModal(selectedAppt)}>
                  Cancel Visit
                </Button>
              </>
            )}
            <Button variant="outline" size="sm" onClick={() => setDetailsModalOpen(false)}>
              Close
            </Button>
          </>
        }
      >
        {detailsLoading && <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Refreshing details...</p>}
        <ToastBanner type="warning" message={detailsError} onDismiss={() => setDetailsError(null)} />
        {selectedAppt && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', backgroundColor: 'var(--bg-page)', borderRadius: 'var(--radius-md)' }}>
              <span className="form-label">Current Status</span>
              <StatusBadge status={selectedAppt.status} />
            </div>
            <div className="ms-form-grid-2">
              <div>
                <div className="form-label">Date</div>
                <div style={{ fontWeight: 600 }}>{formatDate(selectedAppt.scheduledStartTime)}</div>
              </div>
              <div>
                <div className="form-label">Time</div>
                <div style={{ fontWeight: 600 }}>{formatTime(selectedAppt.scheduledStartTime)}</div>
              </div>
            </div>
            <div>
              <div className="form-label">Reason for Visit</div>
              <div style={{ marginTop: '0.25rem', color: 'var(--text-main)' }}>
                {selectedAppt.reasonForVisit || 'General Clinical Consultation'}
              </div>
            </div>
            {selectedAppt.notes && (
              <div>
                <div className="form-label">Notes</div>
                <div style={{ marginTop: '0.25rem', color: 'var(--text-secondary)' }}>{selectedAppt.notes}</div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleAppt)}
        onClose={() => setRescheduleAppt(null)}
        title="Reschedule Consultation"
        subtitle={rescheduleAppt ? `${rescheduleAppt.doctorName} (#${rescheduleAppt.appointmentNumber})` : ''}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setRescheduleAppt(null)} disabled={rescheduleSubmitting}>
              Cancel
            </Button>
            <Button type="submit" form="reschedule-form" variant="primary" size="sm" loading={rescheduleSubmitting}>
              Confirm New Slot
            </Button>
          </>
        }
      >
        <form id="reschedule-form" onSubmit={handleConfirmReschedule}>
          <ToastBanner type="error" message={rescheduleError} onDismiss={() => setRescheduleError(null)} />
          <div className="form-group">
            <label className="form-label" htmlFor="resched-date">Select New Date</label>
            <input
              id="resched-date"
              type="date"
              min={todayStr}
              value={rescheduleDate}
              onChange={(e) => handleRescheduleDateChange(e.target.value)}
              className="form-input"
              required
            />
          </div>

          <div className="form-group">
            <div className="form-label">Available Time Slots</div>
            {rescheduleSlotsLoading ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Checking available slots...</p>
            ) : rescheduleSlotsError ? (
              <div className="alert alert-warning">{rescheduleSlotsError}</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))', gap: '0.5rem' }}>
                {rescheduleSlots.map((slot) => (
                  <Button
                    key={slot}
                    type="button"
                    size="sm"
                    variant={rescheduleSelectedSlot === slot ? 'primary' : 'outline'}
                    onClick={() => setRescheduleSelectedSlot(slot)}
                  >
                    {slot}
                  </Button>
                ))}
              </div>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="resched-reason">Reschedule Note (Optional)</label>
            <input
              id="resched-reason"
              type="text"
              className="form-input"
              placeholder="Optional reason for changing date/time"
              value={rescheduleReason}
              onChange={(e) => setRescheduleReason(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Cancel Modal */}
      <Modal
        isOpen={Boolean(cancelAppt)}
        onClose={() => setCancelAppt(null)}
        title="Cancel Consultation"
        subtitle={cancelAppt ? `Appointment #${cancelAppt.appointmentNumber} • ${cancelAppt.doctorName}` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCancelAppt(null)} disabled={cancelSubmitting}>
              Keep Appointment
            </Button>
            <Button type="submit" form="cancel-appt-form" variant="danger-solid" size="sm" loading={cancelSubmitting}>
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <form id="cancel-appt-form" onSubmit={handleConfirmCancel}>
          <ToastBanner type="error" message={cancelError} onDismiss={() => setCancelError(null)} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.85rem' }}>
            {['Schedule conflict', 'Feeling recovered', 'Booked another physician'].map((preset) => (
              <Button key={preset} type="button" variant="outline" size="sm" onClick={() => setCancelReason(preset)}>
                {preset}
              </Button>
            ))}
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="cancel-reason-textarea">Cancellation Reason *</label>
            <textarea
              id="cancel-reason-textarea"
              rows={3}
              required
              className="form-textarea"
              placeholder="Explain why you need to cancel this appointment..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default PatientAppointmentsPage;
