import React, { useState, useEffect, useCallback } from 'react';
import doctorService from '../../services/doctorService';

export const DoctorAppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [date, setDate] = useState('');

  // Selected appointment for details modal or consultation
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [consultModalAppt, setConsultModalAppt] = useState(null);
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

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await doctorService.getAppointments({ search, status, date });
      setAppointments(data || []);
    } catch (err) {
      console.error('Failed to fetch doctor appointments:', err);
      setError('Could not load appointments. Please check connection.');
    } finally {
      setLoading(false);
    }
  }, [search, status, date]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleUpdateStatus = async (apptId, newStatus) => {
    try {
      await doctorService.updateAppointmentStatus(apptId, newStatus);
      await fetchAppointments();
    } catch (err) {
      console.error('Failed to update status:', err);
      alert('Could not update appointment status: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleStartConsultation = (appt) => {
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
      alert('Clinical diagnosis is required.');
      return;
    }
    setSavingConsult(true);
    try {
      await doctorService.saveConsultation({
        appointmentId: consultModalAppt.id,
        patientId: consultModalAppt.patientId,
        ...consultForm,
      });
      setConsultModalAppt(null);
      await fetchAppointments();
    } catch (err) {
      console.error('Failed to save consultation:', err);
      alert('Could not save consultation: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingConsult(false);
    }
  };

  const getStatusBadge = (st) => {
    switch (st?.toUpperCase()) {
      case 'IN_PROGRESS':
        return { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', label: 'In Consultation' };
      case 'COMPLETED':
        return { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0', label: 'Completed' };
      case 'WAITING':
      case 'CHECKED_IN':
        return { bg: '#fefce8', color: '#a16207', border: '#fef08a', label: 'In Waiting Room' };
      case 'CANCELLED':
        return { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca', label: 'Cancelled' };
      default:
        return { bg: '#f8fafc', color: '#475569', border: '#e2e8f0', label: 'Scheduled' };
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return '--:--';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return isoString;
    }
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          backgroundColor: '#ffffff',
          padding: '1.25rem 1.5rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            My Appointments
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Manage scheduled patient visits, start clinical consultations, and track encounter statuses.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={fetchAppointments}
            style={{
              padding: '0.45rem 0.85rem',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer',
            }}
          >
            Refresh List
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.75rem',
          backgroundColor: '#ffffff',
          padding: '1rem 1.25rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
        }}
      >
        {/* Search */}
        <div style={{ flex: 1, minWidth: '220px', position: 'relative' }}>
          <input
            type="text"
            placeholder="Search by patient name, ID, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* Status Filter */}
        <div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="WAITING">Waiting Room</option>
            <option value="IN_PROGRESS">In Consultation</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        {/* Date Filter */}
        <div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              color: '#334155',
            }}
          />
        </div>

        {(search || status !== 'ALL' || date) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatus('ALL');
              setDate('');
            }}
            style={{
              padding: '0.45rem 0.75rem',
              background: 'none',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '0.8rem',
              color: '#64748b',
              cursor: 'pointer',
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Appointments Table */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          overflow: 'hidden',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '0.85rem 1.25rem' }}>Appt #</th>
                <th style={{ padding: '0.85rem 1rem' }}>Patient Name</th>
                <th style={{ padding: '0.85rem 1rem' }}>Schedule Date & Time</th>
                <th style={{ padding: '0.85rem 1rem' }}>Reason for Visit</th>
                <th style={{ padding: '0.85rem 1rem' }}>Status</th>
                <th style={{ padding: '0.85rem 1.25rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading your appointments...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="6" style={{ padding: '3rem', textAlign: 'center', color: '#dc2626' }}>
                    {error}
                  </td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: '#64748b' }}>
                    No appointments match the selected criteria.
                  </td>
                </tr>
              ) : (
                appointments.map((appt) => {
                  const statusInfo = getStatusBadge(appt.status);
                  const isDone = appt.status === 'COMPLETED';
                  const isCancelled = appt.status === 'CANCELLED';

                  return (
                    <tr
                      key={appt.id}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background-color 0.1s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
                    >
                      <td style={{ padding: '1rem 1.25rem', fontWeight: 700, color: '#0f172a' }}>
                        {appt.appointmentNumber}
                      </td>

                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{appt.patientName}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{appt.patientCode}</div>
                      </td>

                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>
                          {formatTime(appt.scheduledStartTime)} - {formatTime(appt.scheduledEndTime)}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          {new Date(appt.scheduledStartTime).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                        </div>
                      </td>

                      <td style={{ padding: '1rem', maxWidth: '240px', color: '#475569' }}>
                        {appt.reasonForVisit || <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>General Checkup</span>}
                      </td>

                      <td style={{ padding: '1rem' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            backgroundColor: statusInfo.bg,
                            color: statusInfo.color,
                            border: `1px solid ${statusInfo.border}`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {statusInfo.label}
                        </span>
                      </td>

                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                          {!isDone && !isCancelled && (
                            <button
                              type="button"
                              onClick={() => handleStartConsultation(appt)}
                              style={{
                                padding: '0.35rem 0.75rem',
                                backgroundColor: '#0d9488',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '0.78rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Consult
                            </button>
                          )}

                          {!isDone && !isCancelled && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(appt.id, 'COMPLETED')}
                              title="Mark as Completed"
                              style={{
                                padding: '0.35rem 0.65rem',
                                backgroundColor: '#f0fdf4',
                                color: '#16a34a',
                                border: '1px solid #bbf7d0',
                                borderRadius: '6px',
                                fontSize: '0.78rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              ✓ Done
                            </button>
                          )}

                          {!isDone && !isCancelled && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm('Are you sure you want to cancel this appointment?')) {
                                  handleUpdateStatus(appt.id, 'CANCELLED');
                                }
                              }}
                              title="Cancel Appointment"
                              style={{
                                padding: '0.35rem 0.65rem',
                                backgroundColor: '#ffffff',
                                color: '#dc2626',
                                border: '1px solid #fecaca',
                                borderRadius: '6px',
                                fontSize: '0.78rem',
                                cursor: 'pointer',
                              }}
                            >
                              Cancel
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedAppt(appt)}
                            style={{
                              padding: '0.35rem 0.65rem',
                              backgroundColor: '#f8fafc',
                              color: '#475569',
                              border: '1px solid #e2e8f0',
                              borderRadius: '6px',
                              fontSize: '0.78rem',
                              cursor: 'pointer',
                            }}
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Consultation Modal */}
      {consultModalAppt && (
        <div
          style={{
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
            zIndex: 100,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#f8fafc',
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Clinical Encounter Workspace
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  Patient: <strong style={{ color: '#0f172a' }}>{consultModalAppt.patientName}</strong> ({consultModalAppt.patientCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConsultModalAppt(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '1.25rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveConsultation} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Chief Complaint
                </label>
                <input
                  type="text"
                  value={consultForm.chiefComplaint}
                  onChange={(e) => setConsultForm({ ...consultForm, chiefComplaint: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Symptoms & Physical Examination
                </label>
                <textarea
                  rows="2"
                  value={consultForm.symptoms}
                  onChange={(e) => setConsultForm({ ...consultForm, symptoms: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Diagnosis *
                </label>
                <input
                  type="text"
                  required
                  value={consultForm.diagnosis}
                  onChange={(e) => setConsultForm({ ...consultForm, diagnosis: e.target.value })}
                  placeholder="Primary diagnosis..."
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Treatment Plan & Recommendations
                </label>
                <textarea
                  rows="2"
                  value={consultForm.treatmentPlan}
                  onChange={(e) => setConsultForm({ ...consultForm, treatmentPlan: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Follow-up Instructions
                </label>
                <input
                  type="text"
                  value={consultForm.followUpInstructions}
                  onChange={(e) => setConsultForm({ ...consultForm, followUpInstructions: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setConsultModalAppt(null)}
                  style={{ padding: '0.5rem 1rem', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.825rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingConsult}
                  style={{ padding: '0.5rem 1.25rem', backgroundColor: '#0d9488', border: 'none', borderRadius: '6px', color: '#ffffff', fontWeight: 600, fontSize: '0.825rem', cursor: 'pointer' }}
                >
                  {savingConsult ? 'Saving...' : 'Complete & Record Consultation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {selectedAppt && (
        <div
          style={{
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
            zIndex: 100,
            padding: '1rem',
          }}
        >
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', maxWidth: '480px', width: '100%', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>
                Appointment {selectedAppt.appointmentNumber}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '1.25rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.85rem' }}>
              <div><strong>Patient:</strong> {selectedAppt.patientName} ({selectedAppt.patientCode})</div>
              <div><strong>Time:</strong> {formatTime(selectedAppt.scheduledStartTime)} - {formatTime(selectedAppt.scheduledEndTime)}</div>
              <div><strong>Status:</strong> {selectedAppt.status}</div>
              <div><strong>Reason for Visit:</strong> {selectedAppt.reasonForVisit || 'None provided'}</div>
              <div><strong>Blood Group:</strong> {selectedAppt.patientBloodGroup || 'Unknown'}</div>
              <div><strong>Allergies:</strong> {selectedAppt.patientAllergies || 'None recorded'}</div>
            </div>

            <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                style={{ padding: '0.45rem 1rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorAppointmentsPage;

