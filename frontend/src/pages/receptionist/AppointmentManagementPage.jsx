import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ToastBanner from '../../components/common/ToastBanner';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { CalendarIcon, PlusIcon, SearchIcon } from '../../components/common/Icons';
import { toLocalDateString, formatDate, formatTime } from '../../utils/formatters';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'CHECKED_IN', label: 'Checked In' },
  { value: 'WAITING', label: 'Waiting in Lobby' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const AppointmentManagementPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [search, setSearch] = useState(urlSearch);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');

  const [reschedulingAppt, setReschedulingAppt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('09:00');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');

  const [cancellingAppt, setCancellingAppt] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  useEffect(() => {
    if (urlSearch !== search) {
      setSearch(urlSearch);
    }
  }, [urlSearch]);

  const fetchAppointments = useCallback(async (overrideSearch) => {
    setLoading(true);
    setError('');
    try {
      const q = overrideSearch !== undefined ? overrideSearch : search;
      const data = await receptionistService.getAppointments({
        search: q.trim(),
        status: statusFilter,
        date: dateFilter,
      });
      setAppointments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, dateFilter]);

  useEffect(() => {
    fetchAppointments(urlSearch || search);
  }, [statusFilter, dateFilter, urlSearch]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchAppointments(search);
  };

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setDateFilter('');
    if (urlSearch) setSearchParams({});
    fetchAppointments('');
  };

  const handleUpdateStatus = async (apptId, nextStatus) => {
    setUpdatingStatusId(apptId);
    setToast(null);
    try {
      const updated = await receptionistService.updateAppointmentStatus(apptId, nextStatus);
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setToast({
        type: 'success',
        title: 'Status Updated',
        message: `Appointment #${updated.appointmentNumber} moved to ${nextStatus.replace(/_/g, ' ').toLowerCase()}.`,
      });
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Update Failed',
        message: err.response?.data?.message || err.message || 'Failed to update appointment status.',
      });
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const openRescheduleModal = (appt) => {
    setReschedulingAppt(appt);
    setRescheduleError('');
    if (appt.scheduledStartTime) {
      const dt = new Date(appt.scheduledStartTime);
      setRescheduleDate(toLocalDateString(dt));
      const hours = String(dt.getHours()).padStart(2, '0');
      const minutes = String(dt.getMinutes()).padStart(2, '0');
      setRescheduleTime(`${hours}:${minutes}`);
    } else {
      setRescheduleDate(toLocalDateString());
      setRescheduleTime('09:00');
    }
    setRescheduleReason('');
  };

  const handleSaveReschedule = async (e) => {
    e.preventDefault();
    if (!reschedulingAppt) return;
    setRescheduleLoading(true);
    setRescheduleError('');

    try {
      const localStart = new Date(`${rescheduleDate}T${rescheduleTime}:00`);
      const localEnd = new Date(localStart.getTime() + 30 * 60000);

      const updated = await receptionistService.rescheduleAppointment(reschedulingAppt.id, {
        newStartTime: localStart.toISOString(),
        newEndTime: localEnd.toISOString(),
        reason: rescheduleReason.trim(),
      });

      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setReschedulingAppt(null);
      setToast({
        type: 'success',
        title: 'Appointment Rescheduled',
        message: `Updated #${updated.appointmentNumber} to ${formatDate(updated.scheduledStartTime)} at ${formatTime(updated.scheduledStartTime)}.`,
      });
    } catch (err) {
      setRescheduleError(err.response?.data?.message || err.message || 'Double-booking or scheduling error.');
    } finally {
      setRescheduleLoading(false);
    }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancellingAppt) return;
    setCancelLoading(true);
    setCancelError('');

    try {
      const updated = await receptionistService.cancelAppointment(cancellingAppt.id, cancelReason.trim());
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setCancellingAppt(null);
      setToast({
        type: 'info',
        title: 'Appointment Cancelled',
        message: `Appointment #${updated.appointmentNumber} has been cancelled.`,
      });
    } catch (err) {
      setCancelError(err.response?.data?.message || err.message || 'Failed to cancel appointment.');
    } finally {
      setCancelLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Appointment Desk & Scheduling"
        subtitle="Manage outpatient intake check-ins, room routing, rescheduling, and cancellations."
        actions={
          <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-allocation')}>
            <PlusIcon size={15} />
            Allocate Patient
          </Button>
        }
      />

      {toast && (
        <div style={{ marginBottom: '1.25rem' }}>
          <ToastBanner
            type={toast.type}
            title={toast.title}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <Card style={{ marginBottom: '1.25rem' }}>
        <form onSubmit={handleSearchSubmit} className="filter-bar" style={{ marginBottom: 0 }}>
          <div className="filter-group" style={{ flex: '1 1 260px' }}>
            <label htmlFor="appt-search" className="form-label" style={{ marginBottom: '0.35rem' }}>
              Search Patient, Doctor, or Token
            </label>
            <div style={{ position: 'relative' }}>
              <SearchIcon
                size={15}
                style={{
                  position: 'absolute',
                  left: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                id="appt-search"
                type="text"
                className="form-input"
                placeholder="Patient name, code, doctor, or appointment #..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
              />
            </div>
          </div>

          <div className="filter-group" style={{ minWidth: '170px' }}>
            <label htmlFor="appt-status" className="form-label" style={{ marginBottom: '0.35rem' }}>
              Status
            </label>
            <select
              id="appt-status"
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div className="filter-group" style={{ minWidth: '160px' }}>
            <label htmlFor="appt-date" className="form-label" style={{ marginBottom: '0.35rem' }}>
              Date
            </label>
            <input
              id="appt-date"
              type="date"
              className="form-input"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
            <Button type="submit" variant="primary" size="sm">Apply</Button>
            {(search || statusFilter !== 'ALL' || dateFilter) && (
              <Button type="button" variant="outline" size="sm" onClick={handleClearFilters}>
                Clear
              </Button>
            )}
          </div>
        </form>
      </Card>

      {/* Table */}
      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={6} cols={6} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={() => fetchAppointments(search)} />
          </div>
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={<CalendarIcon size={26} />}
            title="No appointments found"
            description="No consultations match the selected filters."
            action={
              <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-allocation')}>
                Allocate Patient Slot
              </Button>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Appt #</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Scheduled</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Desk Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => {
                  const isUpdating = updatingStatusId === appt.id;
                  return (
                    <tr key={appt.id}>
                      <td>
                        <code style={{ fontWeight: 700, fontSize: '0.78rem', backgroundColor: 'var(--bg-subtle)', padding: '0.2rem 0.45rem', borderRadius: 'var(--radius-sm)' }}>
                          {appt.appointmentNumber}
                        </code>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{appt.patientName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {appt.patientCode} • {appt.patientPhone || 'No phone'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{appt.doctorName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{appt.doctorSpecialization}</div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 700, color: 'var(--primary-800)' }}>{formatTime(appt.scheduledStartTime)}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(appt.scheduledStartTime)}</div>
                      </td>
                      <td style={{ maxWidth: '210px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {appt.reasonForVisit || 'Routine Consultation'}
                      </td>
                      <td>
                        <StatusBadge status={appt.status} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {appt.status === 'SCHEDULED' && (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleUpdateStatus(appt.id, 'CHECKED_IN')}
                            >
                              Mark Arrived
                            </Button>
                          )}
                          {appt.status === 'CHECKED_IN' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleUpdateStatus(appt.id, 'WAITING')}
                            >
                              Send to Lobby
                            </Button>
                          )}
                          {appt.status === 'WAITING' && (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleUpdateStatus(appt.id, 'IN_PROGRESS')}
                            >
                              Send to Room
                            </Button>
                          )}
                          {appt.status === 'IN_PROGRESS' && (
                            <Button
                              variant="success"
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => handleUpdateStatus(appt.id, 'COMPLETED')}
                            >
                              Complete
                            </Button>
                          )}
                          {['SCHEDULED', 'CHECKED_IN', 'WAITING'].includes(appt.status) && (
                            <>
                              <Button variant="secondary" size="sm" onClick={() => openRescheduleModal(appt)}>
                                Reschedule
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                  setCancellingAppt(appt);
                                  setCancelReason('');
                                  setCancelError('');
                                }}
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
      <Modal
        isOpen={Boolean(reschedulingAppt)}
        onClose={() => !rescheduleLoading && setReschedulingAppt(null)}
        title={`Reschedule Appointment #${reschedulingAppt?.appointmentNumber || ''}`}
        subtitle={`${reschedulingAppt?.patientName || ''} with ${reschedulingAppt?.doctorName || ''}`}
        size="sm"
      >
        <form onSubmit={handleSaveReschedule}>
          {rescheduleError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {rescheduleError}
            </div>
          )}
          <fieldset disabled={rescheduleLoading} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="ms-form-grid-2" style={{ marginBottom: '0.85rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="resched-date" className="form-label">New Date</label>
                <input
                  id="resched-date"
                  type="date"
                  className="form-input"
                  required
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="resched-time" className="form-label">Start Time</label>
                <input
                  id="resched-time"
                  type="time"
                  className="form-input"
                  required
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="resched-reason" className="form-label">Reason for Rescheduling</label>
              <input
                id="resched-reason"
                type="text"
                className="form-input"
                placeholder="Optional note..."
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setReschedulingAppt(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={rescheduleLoading}>
                Save New Slot
              </Button>
            </div>
          </fieldset>
        </form>
      </Modal>

      {/* Cancel Confirmation Modal */}
      <Modal
        isOpen={Boolean(cancellingAppt)}
        onClose={() => !cancelLoading && setCancellingAppt(null)}
        title={`Cancel Appointment #${cancellingAppt?.appointmentNumber || ''}`}
        subtitle={`This releases the slot reserved for ${cancellingAppt?.patientName || 'patient'}.`}
        size="sm"
      >
        <form onSubmit={handleConfirmCancel}>
          {cancelError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {cancelError}
            </div>
          )}
          <fieldset disabled={cancelLoading} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="form-group">
              <label htmlFor="cancel-reason" className="form-label">Cancellation Reason</label>
              <textarea
                id="cancel-reason"
                rows="3"
                className="form-textarea"
                placeholder="e.g. Patient requested cancellation or rescheduled externally"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setCancellingAppt(null)}>
                Keep Appointment
              </Button>
              <Button type="submit" variant="danger-solid" size="sm" loading={cancelLoading}>
                Confirm Cancellation
              </Button>
            </div>
          </fieldset>
        </form>
      </Modal>
    </div>
  );
};

export default AppointmentManagementPage;
