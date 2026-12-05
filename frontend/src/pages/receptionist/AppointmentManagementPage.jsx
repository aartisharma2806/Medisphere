import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import receptionistService from '../../services/receptionistService';

export const AppointmentManagementPage = () => {
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');

  // Reschedule Modal State
  const [reschedulingAppt, setReschedulingAppt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('09:00');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');

  // Cancel Modal State
  const [cancellingAppt, setCancellingAppt] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState('');

  // Status Change State
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const fetchAppointments = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await receptionistService.getAppointments({
        search: search.trim(),
        status: statusFilter,
        date: dateFilter,
      });
      setAppointments(data);
    } catch (err) {
      console.error('[MediSphere] Failed to load appointments:', err);
      setError(err.response?.data?.message || err.message || 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [statusFilter, dateFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchAppointments();
  };

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setDateFilter('');
    fetchAppointments();
  };

  // Status Transitions
  const handleUpdateStatus = async (apptId, nextStatus) => {
    setUpdatingStatusId(apptId);
    try {
      const updated = await receptionistService.updateAppointmentStatus(apptId, nextStatus);
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to update appointment status.');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // Open Reschedule Modal
  const openRescheduleModal = (appt) => {
    setReschedulingAppt(appt);
    setRescheduleError('');
    if (appt.scheduledStartTime) {
      const dt = new Date(appt.scheduledStartTime);
      setRescheduleDate(dt.toISOString().split('T')[0]);
      const hours = String(dt.getHours()).padStart(2, '0');
      const minutes = String(dt.getMinutes()).padStart(2, '0');
      setRescheduleTime(`${hours}:${minutes}`);
    } else {
      setRescheduleDate(new Date().toISOString().split('T')[0]);
      setRescheduleTime('09:00');
    }
    setRescheduleReason('');
  };

  const handleSaveReschedule = async (e) => {
    e.preventDefault();
    setRescheduleLoading(true);
    setRescheduleError('');

    try {
      const startDateTime = new Date(`${rescheduleDate}T${rescheduleTime}:00Z`).toISOString();
      // Assume 30 minute duration
      const endDateObj = new Date(new Date(`${rescheduleDate}T${rescheduleTime}:00Z`).getTime() + 30 * 60000);
      const endDateTime = endDateObj.toISOString();

      const updated = await receptionistService.rescheduleAppointment(reschedulingAppt.id, {
        newStartTime: startDateTime,
        newEndTime: endDateTime,
        reason: rescheduleReason.trim(),
      });

      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setReschedulingAppt(null);
    } catch (err) {
      console.error('[MediSphere] Reschedule failed:', err);
      setRescheduleError(err.response?.data?.message || err.message || 'Double-booking or scheduling error.');
    } finally {
      setRescheduleLoading(false);
    }
  };

  // Open Cancel Modal
  const openCancelModal = (appt) => {
    setCancellingAppt(appt);
    setCancelReason('');
    setCancelError('');
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    setCancelLoading(true);
    setCancelError('');

    try {
      const updated = await receptionistService.cancelAppointment(cancellingAppt.id, cancelReason.trim());
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setCancellingAppt(null);
    } catch (err) {
      console.error('[MediSphere] Cancellation failed:', err);
      setCancelError(err.response?.data?.message || err.message || 'Failed to cancel appointment.');
    } finally {
      setCancelLoading(false);
    }
  };

  const formatDateTime = (isoString) => {
    if (!isoString) return '--';
    try {
      const d = new Date(isoString);
      return {
        date: d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
        time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    } catch {
      return { date: isoString, time: '' };
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'CONFIRMED':
        return { bg: '#dbeafe', text: '#1e40af', label: 'Confirmed' };
      case 'CHECKED_IN':
        return { bg: '#e0f2fe', text: '#0369a1', label: 'Checked In' };
      case 'WAITING':
        return { bg: '#fef3c7', text: '#92400e', label: 'Waiting in Lobby' };
      case 'IN_PROGRESS':
        return { bg: '#ede9fe', text: '#5b21b6', label: 'In Progress' };
      case 'COMPLETED':
        return { bg: '#dcfce7', text: '#166534', label: 'Completed' };
      case 'CANCELLED':
        return { bg: '#fee2e2', text: '#991b1b', label: 'Cancelled' };
      case 'SCHEDULED':
      default:
        return { bg: '#f1f5f9', text: '#475569', label: 'Scheduled' };
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        backgroundColor: 'var(--bg-surface)',
        padding: '1.5rem 2rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <Link to="/receptionist/dashboard" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Reception Desk
            </Link>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>/</span>
            <span style={{ color: 'var(--primary-600)', fontSize: '0.85rem', fontWeight: 600 }}>Appointments</span>
          </div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, margin: 0 }}>Appointment Management Desk</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', fontSize: '0.925rem' }}>
            Search, filter, reschedule, cancel, and transition patient visits across hospital clinical rosters.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => navigate('/receptionist/patient-allocation')}
          style={{ padding: '0.625rem 1.25rem', fontWeight: 600 }}
        >
          + Allocate New Appointment
        </Button>
      </div>

      {/* Filter Toolbar */}
      <Card>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: '240px' }}>
            <label className="form-label" htmlFor="apptSearch">Search</label>
            <input
              id="apptSearch"
              type="text"
              className="form-input"
              placeholder="Search by Patient Name, ID, or Appointment #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ minWidth: '180px' }}>
            <label className="form-label" htmlFor="statusFilter">Status</label>
            <select
              id="statusFilter"
              className="form-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CHECKED_IN">Checked In</option>
              <option value="WAITING">Waiting</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div style={{ minWidth: '170px' }}>
            <label className="form-label" htmlFor="dateFilter">Appointment Date</label>
            <input
              id="dateFilter"
              type="date"
              className="form-input"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>

          <Button type="submit" variant="primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <span>Filter</span>
          </Button>

          {(search || statusFilter !== 'ALL' || dateFilter) && (
            <Button type="button" variant="outline" onClick={handleClearFilters}>
              Reset Filters
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setDateFilter(new Date().toISOString().split('T')[0]);
            }}
          >
            Today's Visits
          </Button>
        </form>
      </Card>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-error">
          <div>{error}</div>
        </div>
      )}

      {/* Appointment Table */}
      <Card title={`Consultation Appointments (${appointments.length})`}>
        {loading ? (
          <div style={{ padding: '3.5rem', textAlign: 'center' }}>
            <LoadingSpinner />
            <p style={{ marginTop: '0.75rem', color: 'var(--text-secondary)' }}>Loading appointments...</p>
          </div>
        ) : appointments.length === 0 ? (
          <div style={{
            padding: '3rem 1.5rem',
            textAlign: 'center',
            backgroundColor: 'var(--bg-page)',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border-color)'
          }}>
            <p style={{ fontWeight: 600, color: 'var(--text-secondary)', margin: 0 }}>
              No appointments matching the specified filter criteria.
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.25rem 0 1rem' }}>
              You can allocate a patient or clear active filters to view all entries.
            </p>
            <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-allocation')}>
              + Allocate New Appointment
            </Button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Appointment #</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Patient</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Doctor & Dept</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Date & Slot</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Reason</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Status</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Intake Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => {
                  const dt = formatDateTime(appt.scheduledStartTime);
                  const badge = getStatusBadge(appt.status);
                  const isUpdating = updatingStatusId === appt.id;

                  return (
                    <tr key={appt.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '0.2rem 0.45rem',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: '#f1f5f9',
                          color: 'var(--text-main)',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          fontFamily: 'monospace'
                        }}>
                          {appt.appointmentNumber}
                        </span>
                      </td>

                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{appt.patientName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {appt.patientCode} • {appt.patientPhone || 'No phone'}
                        </div>
                      </td>

                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <div style={{ fontWeight: 600 }}>{appt.doctorName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {appt.doctorSpecialization}
                        </div>
                      </td>

                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <div style={{ fontWeight: 700, color: 'var(--primary-700)' }}>{dt.time}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{dt.date}</div>
                      </td>

                      <td style={{ padding: '0.875rem 0.5rem', maxWidth: '200px' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {appt.reasonForVisit || 'Routine Consultation'}
                        </span>
                      </td>

                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: badge.bg,
                          color: badge.text
                        }}>
                          {badge.label}
                        </span>
                      </td>

                      <td style={{ padding: '0.875rem 0.5rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {/* Arrived / Check-in Quick Transition */}
                          {appt.status === 'SCHEDULED' && (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleUpdateStatus(appt.id, 'CHECKED_IN')}
                            >
                              {isUpdating ? '...' : 'Mark Arrived'}
                            </Button>
                          )}

                          {appt.status === 'CHECKED_IN' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleUpdateStatus(appt.id, 'WAITING')}
                            >
                              {isUpdating ? '...' : 'Send to Lobby'}
                            </Button>
                          )}

                          {appt.status === 'WAITING' && (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleUpdateStatus(appt.id, 'IN_PROGRESS')}
                              style={{ backgroundColor: '#6d28d9', borderColor: '#6d28d9' }}
                            >
                              {isUpdating ? '...' : 'Send to Doctor'}
                            </Button>
                          )}

                          {appt.status === 'IN_PROGRESS' && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleUpdateStatus(appt.id, 'COMPLETED')}
                              style={{ color: '#16a34a', borderColor: '#86efac' }}
                            >
                              {isUpdating ? '...' : 'Complete Visit'}
                            </Button>
                          )}

                          {/* Reschedule & Cancel actions (available for active appointments) */}
                          {['SCHEDULED', 'CHECKED_IN', 'WAITING'].includes(appt.status) && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openRescheduleModal(appt)}
                              >
                                Reschedule
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openCancelModal(appt)}
                                style={{ color: '#dc2626', borderColor: '#fca5a5' }}
                              >
                                Cancel
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Reschedule Modal */}
      {reschedulingAppt && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1.5rem'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-lg)',
            width: '100%',
            maxWidth: '540px',
            padding: '2rem',
            boxShadow: 'var(--shadow-lg)',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Reschedule Consultation</h2>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Appt #{reschedulingAppt.appointmentNumber} • {reschedulingAppt.patientName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReschedulingAppt(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            </div>

            <div style={{
              backgroundColor: '#f0fdfa',
              border: '1px solid #ccfbf1',
              borderRadius: 'var(--radius-sm)',
              padding: '0.625rem 0.875rem',
              fontSize: '0.825rem',
              color: 'var(--primary-700)',
              marginBottom: '1.25rem'
            }}>
              Assigned Doctor: <strong>{reschedulingAppt.doctorName}</strong> ({reschedulingAppt.doctorSpecialization}). The backend will automatically validate time slots to prevent double-booking.
            </div>

            {rescheduleError && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                <div>{rescheduleError}</div>
              </div>
            )}

            <form onSubmit={handleSaveReschedule}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="newRescheduleDate">New Appointment Date *</label>
                  <input
                    id="newRescheduleDate"
                    type="date"
                    className="form-input"
                    min={new Date().toISOString().split('T')[0]}
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    required
                    disabled={rescheduleLoading}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="newRescheduleTime">New Consultation Time *</label>
                  <input
                    id="newRescheduleTime"
                    type="time"
                    className="form-input"
                    value={rescheduleTime}
                    onChange={(e) => setRescheduleTime(e.target.value)}
                    required
                    disabled={rescheduleLoading}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                    Consultation duration will be set to standard 30 minutes.
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="rescheduleReason">Reason for Rescheduling</label>
                  <input
                    id="rescheduleReason"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Patient requested morning slot change"
                    value={rescheduleReason}
                    onChange={(e) => setRescheduleReason(e.target.value)}
                    disabled={rescheduleLoading}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <Button type="button" variant="outline" onClick={() => setReschedulingAppt(null)} disabled={rescheduleLoading}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={rescheduleLoading}>
                  {rescheduleLoading ? 'Verifying Availability...' : 'Confirm Reschedule'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {cancellingAppt && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1.5rem'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-lg)',
            width: '100%',
            maxWidth: '500px',
            padding: '2rem',
            boxShadow: 'var(--shadow-lg)',
            border: '1px solid #fca5a5'
          }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.5rem', color: '#dc2626' }}>
              Cancel Appointment?
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0 0 1rem' }}>
              Are you sure you want to cancel appointment <strong>#{cancellingAppt.appointmentNumber}</strong> for <strong>{cancellingAppt.patientName}</strong>?
            </p>

            {cancelError && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                <div>{cancelError}</div>
              </div>
            )}

            <form onSubmit={handleConfirmCancel}>
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label" htmlFor="cancelReasonInput">Cancellation Reason (optional)</label>
                <input
                  id="cancelReasonInput"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Patient emergency / No-show"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  disabled={cancelLoading}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <Button type="button" variant="outline" onClick={() => setCancellingAppt(null)} disabled={cancelLoading}>
                  Keep Appointment
                </Button>
                <Button type="submit" variant="primary" style={{ backgroundColor: '#dc2626', borderColor: '#dc2626' }} disabled={cancelLoading}>
                  {cancelLoading ? 'Cancelling...' : 'Confirm Cancellation'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentManagementPage;
