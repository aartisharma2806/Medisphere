import React, { useState, useEffect, useCallback } from 'react';
import doctorService from '../../services/doctorService';
import { formatDate, formatTime } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ToastBanner from '../../components/common/ToastBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { RefreshIcon } from '../../components/common/Icons';

export const DoctorAppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [banner, setBanner] = useState(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [date, setDate] = useState('');

  const [selectedAppt, setSelectedAppt] = useState(null);
  const [cancelTargetId, setCancelTargetId] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const [consultModalAppt, setConsultModalAppt] = useState(null);
  const [consultError, setConsultError] = useState('');
  const [consultForm, setConsultForm] = useState({
    chiefComplaint: '',
    symptoms: '',
    diagnosis: '',
    clinicalNotes: '',
    treatmentPlan: '',
    followUpInstructions: '',
    status: 'COMPLETED',
  });
  const [savingConsult, setSavingConsult] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await doctorService.getAppointments({ search: debouncedSearch, status, date });
      setAppointments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load appointments. Please verify connection.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, date]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleUpdateStatus = async (apptId, newStatus) => {
    try {
      await doctorService.updateAppointmentStatus(apptId, newStatus);
      setBanner({ type: 'success', message: `Appointment status updated to ${newStatus.replace(/_/g, ' ')}.` });
      await fetchAppointments();
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || 'Could not update appointment status.' });
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTargetId) return;
    setCancelling(true);
    try {
      await doctorService.updateAppointmentStatus(cancelTargetId, 'CANCELLED');
      setCancelTargetId(null);
      setBanner({ type: 'success', message: 'Appointment marked as cancelled.' });
      await fetchAppointments();
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || 'Could not cancel appointment.' });
    } finally {
      setCancelling(false);
    }
  };

  const handleStartConsultation = (appt) => {
    setConsultError('');
    setConsultModalAppt(appt);
    setConsultForm({
      chiefComplaint: appt.reasonForVisit || '',
      symptoms: '',
      diagnosis: '',
      clinicalNotes: '',
      treatmentPlan: '',
      followUpInstructions: 'Follow medication instructions. Return in 7 days if symptoms persist.',
      status: 'COMPLETED',
    });
  };

  const handleSaveConsultation = async (e) => {
    e.preventDefault();
    if (!consultForm.diagnosis.trim()) {
      setConsultError('Clinical diagnosis is required.');
      return;
    }
    setSavingConsult(true);
    setConsultError('');
    try {
      await doctorService.saveConsultation({
        appointmentId: consultModalAppt.id,
        patientId: consultModalAppt.patientId,
        ...consultForm,
      });
      setConsultModalAppt(null);
      setBanner({ type: 'success', message: `Consultation saved for ${consultModalAppt.patientName}.` });
      await fetchAppointments();
    } catch (err) {
      setConsultError(err.response?.data?.message || err.message || 'Could not save consultation.');
    } finally {
      setSavingConsult(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Clinical Roster"
        title="My Appointments"
        subtitle="Manage scheduled patient visits, initiate clinical consultations, and update encounter statuses."
        actions={
          <Button variant="outline" size="sm" onClick={fetchAppointments}>
            <RefreshIcon size={15} />
            Refresh List
          </Button>
        }
      />

      {banner && <ToastBanner type={banner.type} message={banner.message} onDismiss={() => setBanner(null)} />}

      <div className="filter-bar">
        <div className="filter-group" style={{ width: '100%' }}>
          <div style={{ flex: '1 1 220px' }}>
            <label htmlFor="doc-appt-search" className="form-label">Search</label>
            <input
              id="doc-appt-search"
              type="search"
              className="form-input"
              placeholder="Patient name, code, or appointment #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ flex: '0 1 180px' }}>
            <label htmlFor="doc-appt-status" className="form-label">Status</label>
            <select id="doc-appt-status" className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="WAITING">In Waiting Room</option>
              <option value="IN_PROGRESS">In Consultation</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
          <div style={{ flex: '0 1 170px' }}>
            <label htmlFor="doc-appt-date" className="form-label">Date</label>
            <input id="doc-appt-date" type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {(search || status !== 'ALL' || date) && (
            <div style={{ alignSelf: 'end' }}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setDebouncedSearch('');
                  setStatus('ALL');
                  setDate('');
                }}
              >
                Clear Filters
              </Button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading appointments..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchAppointments} />
      ) : appointments.length === 0 ? (
        <EmptyState title="No appointments found" description="No patient consultations match your active filters." />
      ) : (
        <div className="table-responsive">
          <table className="saas-table">
            <thead>
              <tr>
                <th>Appt #</th>
                <th>Patient</th>
                <th>Schedule</th>
                <th>Reason for Visit</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => {
                const st = String(appt.status || '').toUpperCase();
                const isModifiable = st !== 'COMPLETED' && st !== 'CANCELLED' && st !== 'NO_SHOW';
                return (
                  <tr key={appt.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--navy-900)' }}>
                      {appt.appointmentNumber || '—'}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{appt.patientName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{appt.patientCode}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{formatDate(appt.scheduledStartTime, { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{formatTime(appt.scheduledStartTime)}</div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', maxWidth: '240px' }}>{appt.reasonForVisit || 'General consultation'}</td>
                    <td><StatusBadge status={appt.status} /></td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {isModifiable && (
                          <>
                            <Button variant="primary" size="sm" onClick={() => handleStartConsultation(appt)}>
                              Consult
                            </Button>
                            <Button variant="success" size="sm" onClick={() => handleUpdateStatus(appt.id, 'COMPLETED')}>
                              ✓ Done
                            </Button>
                            <Button variant="danger" size="sm" onClick={() => setCancelTargetId(appt.id)}>
                              Cancel
                            </Button>
                          </>
                        )}
                        <Button variant="outline" size="sm" onClick={() => setSelectedAppt(appt)}>
                          Details
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTargetId)}
        onClose={() => setCancelTargetId(null)}
        onConfirm={handleConfirmCancel}
        loading={cancelling}
        title="Cancel Appointment"
        message="Are you sure you want to cancel this scheduled appointment? This releases the patient's consultation window."
        confirmLabel="Cancel Appointment"
      />

      <Modal
        isOpen={Boolean(consultModalAppt)}
        onClose={() => setConsultModalAppt(null)}
        title="Clinical Encounter Workspace"
        subtitle={consultModalAppt ? `${consultModalAppt.patientName} (${consultModalAppt.patientCode})` : ''}
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setConsultModalAppt(null)} disabled={savingConsult}>Cancel</Button>
            <Button type="submit" form="doc-appt-consult-form" variant="primary" size="sm" loading={savingConsult}>
              Save Clinical Notes
            </Button>
          </>
        }
      >
        <form id="doc-appt-consult-form" onSubmit={handleSaveConsultation}>
          <ToastBanner type="error" message={consultError} onDismiss={() => setConsultError('')} />
          <div className="form-group">
            <label className="form-label" htmlFor="appt-consult-complaint">Chief Complaint</label>
            <input id="appt-consult-complaint" type="text" className="form-input" value={consultForm.chiefComplaint} onChange={(e) => setConsultForm({ ...consultForm, chiefComplaint: e.target.value })} />
          </div>
          <div className="ms-form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="appt-consult-diagnosis">Diagnosis *</label>
              <input id="appt-consult-diagnosis" type="text" required className="form-input" value={consultForm.diagnosis} onChange={(e) => setConsultForm({ ...consultForm, diagnosis: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="appt-consult-status">Encounter Status</label>
              <select id="appt-consult-status" className="form-select" value={consultForm.status} onChange={(e) => setConsultForm({ ...consultForm, status: e.target.value })}>
                <option value="COMPLETED">Completed</option>
                <option value="IN_PROGRESS">In Progress</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="appt-consult-symptoms">Symptoms & Observations</label>
            <input id="appt-consult-symptoms" type="text" className="form-input" value={consultForm.symptoms} onChange={(e) => setConsultForm({ ...consultForm, symptoms: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="appt-consult-notes">Clinical Notes</label>
            <textarea id="appt-consult-notes" rows={2} className="form-textarea" value={consultForm.clinicalNotes} onChange={(e) => setConsultForm({ ...consultForm, clinicalNotes: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="appt-consult-plan">Treatment Plan</label>
            <textarea id="appt-consult-plan" rows={2} className="form-textarea" value={consultForm.treatmentPlan} onChange={(e) => setConsultForm({ ...consultForm, treatmentPlan: e.target.value })} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="appt-consult-followup">Follow-Up Instructions</label>
            <input id="appt-consult-followup" type="text" className="form-input" value={consultForm.followUpInstructions} onChange={(e) => setConsultForm({ ...consultForm, followUpInstructions: e.target.value })} />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(selectedAppt)}
        onClose={() => setSelectedAppt(null)}
        title={`Appointment #${selectedAppt?.appointmentNumber || ''}`}
        subtitle={selectedAppt ? `${selectedAppt.patientName} (${selectedAppt.patientCode})` : ''}
        size="sm"
        footer={<Button variant="primary" size="sm" onClick={() => setSelectedAppt(null)}>Close</Button>}
      >
        {selectedAppt && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
            <div><strong>Status:</strong> <StatusBadge status={selectedAppt.status} /></div>
            <div><strong>Scheduled:</strong> {formatDate(selectedAppt.scheduledStartTime)} at {formatTime(selectedAppt.scheduledStartTime)}</div>
            <div><strong>Reason:</strong> {selectedAppt.reasonForVisit || 'General Clinical Consultation'}</div>
            <div><strong>Blood Group:</strong> {selectedAppt.patientBloodGroup || 'Not recorded'}</div>
            <div><strong>Known Allergies:</strong> {selectedAppt.patientKnownAllergies || 'None recorded'}</div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DoctorAppointmentsPage;
