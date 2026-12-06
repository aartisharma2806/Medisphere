import React, { useState, useEffect, useCallback } from 'react';
import doctorService from '../../services/doctorService';
import { formatDate } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ToastBanner from '../../components/common/ToastBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { RefreshIcon } from '../../components/common/Icons';

export const DoctorPatientsPage = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [banner, setBanner] = useState(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patientDetails, setPatientDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState('');

  const [consultPatient, setConsultPatient] = useState(null);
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

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await doctorService.getAssignedPatients(debouncedSearch);
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not retrieve patient directory. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const handleOpenRecord = async (patientId) => {
    setSelectedPatientId(patientId);
    setPatientDetails(null);
    setDetailsError('');
    setLoadingDetails(true);
    try {
      const details = await doctorService.getPatientDetails(patientId);
      setPatientDetails(details);
    } catch (err) {
      setDetailsError(err.response?.data?.message || 'Could not load patient medical record.');
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleStartConsultation = (patient) => {
    setConsultError('');
    setConsultPatient(patient);
    setConsultForm({
      chiefComplaint: '',
      symptoms: '',
      diagnosis: '',
      clinicalNotes: '',
      treatmentPlan: '',
      followUpInstructions: 'Return in 7 days if symptoms persist.',
      status: 'COMPLETED',
    });
  };

  const handleSaveConsultation = async (e) => {
    e.preventDefault();
    if (!consultForm.diagnosis.trim()) {
      setConsultError('Please enter a clinical diagnosis.');
      return;
    }
    setSavingConsult(true);
    setConsultError('');
    try {
      await doctorService.saveConsultation({
        patientId: consultPatient.id,
        ...consultForm,
      });
      setConsultPatient(null);
      setBanner({ type: 'success', message: `Consultation saved for ${consultPatient.fullName}.` });
      await fetchPatients();
      if (selectedPatientId === consultPatient.id) {
        handleOpenRecord(selectedPatientId);
      }
    } catch (err) {
      setConsultError(err.response?.data?.message || err.message || 'Could not save consultation.');
    } finally {
      setSavingConsult(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Patient Registry"
        title="My Patients Directory"
        subtitle="Clinical patient profiles assigned to or examined by you."
        actions={
          <Button variant="outline" size="sm" onClick={fetchPatients}>
            <RefreshIcon size={15} />
            Refresh Directory
          </Button>
        }
      />

      {banner && <ToastBanner type={banner.type} message={banner.message} onDismiss={() => setBanner(null)} />}

      <div className="filter-bar">
        <div className="filter-group" style={{ width: '100%' }}>
          <div style={{ flex: '1 1 260px' }}>
            <label htmlFor="doc-patient-search" className="form-label">Search Patients</label>
            <input
              id="doc-patient-search"
              type="search"
              className="form-input"
              placeholder="Search by name, patient code, phone, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {search && (
            <div style={{ alignSelf: 'end' }}>
              <Button variant="outline" size="sm" onClick={() => { setSearch(''); setDebouncedSearch(''); }}>
                Clear
              </Button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading patient directory..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchPatients} />
      ) : patients.length === 0 ? (
        <EmptyState title="No assigned patients found" description="Patients allocated to you or with prior visits will appear here." />
      ) : (
        <div className="table-responsive">
          <table className="saas-table">
            <thead>
              <tr>
                <th>Patient Code</th>
                <th>Patient Name</th>
                <th>Age / Gender</th>
                <th>Blood Group</th>
                <th>Known Allergies</th>
                <th>Total Visits</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--navy-900)' }}>{p.patientCode}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{p.fullName}</div>
                    {p.phoneNumber && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.phoneNumber}</div>}
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {p.age ? `${p.age} yrs` : '—'} • {p.gender || 'Unspecified'}
                  </td>
                  <td>
                    {p.bloodGroup ? <span className="status-pill status-pill-danger">{p.bloodGroup}</span> : '—'}
                  </td>
                  <td style={{ color: 'var(--text-secondary)', maxWidth: '200px' }}>{p.knownAllergies || 'None'}</td>
                  <td style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{p.totalAppointmentsCount ?? 0}</td>
                  <td>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <Button variant="primary" size="sm" onClick={() => handleStartConsultation(p)}>
                        + Consult
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleOpenRecord(p.id)}>
                        Medical Record
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Medical Record Modal */}
      <Modal
        isOpen={Boolean(selectedPatientId)}
        onClose={() => { setSelectedPatientId(null); setPatientDetails(null); }}
        title="Patient Clinical Record & History"
        subtitle={
          patientDetails?.patient
            ? `${patientDetails.patient.fullName} • ${patientDetails.patient.patientCode} • Blood: ${patientDetails.patient.bloodGroup || 'N/A'}`
            : ''
        }
        size="lg"
        footer={
          <Button variant="primary" size="sm" onClick={() => { setSelectedPatientId(null); setPatientDetails(null); }}>
            Close Record
          </Button>
        }
      >
        {loadingDetails ? (
          <LoadingSpinner message="Loading clinical encounters..." />
        ) : detailsError ? (
          <ErrorState message={detailsError} onRetry={() => handleOpenRecord(selectedPatientId)} />
        ) : patientDetails ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="ms-form-grid-2" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-page)', border: '1px solid var(--border-color)', fontSize: '0.88rem' }}>
              <div><strong>Gender:</strong> {patientDetails.patient?.gender || 'N/A'}</div>
              <div><strong>Age:</strong> {patientDetails.patient?.age ? `${patientDetails.patient.age} yrs` : 'N/A'}</div>
              <div><strong>Blood Group:</strong> {patientDetails.patient?.bloodGroup || 'Unknown'}</div>
              <div><strong>Allergies:</strong> {patientDetails.patient?.knownAllergies || 'None'}</div>
              <div><strong>Emergency Contact:</strong> {patientDetails.patient?.emergencyContactName || 'N/A'}</div>
              <div><strong>Emergency Phone:</strong> {patientDetails.patient?.emergencyContactPhone || 'N/A'}</div>
            </div>

            <div>
              <h4 style={{ marginBottom: '0.6rem' }}>Clinical Consultations ({patientDetails.consultations?.length || 0})</h4>
              {!patientDetails.consultations || patientDetails.consultations.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No past consultations recorded.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {patientDetails.consultations.map((c) => (
                    <div key={c.id} style={{ padding: '0.75rem 0.95rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontWeight: 700 }}>
                        <span>Diagnosis: {c.diagnosis}</span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{formatDate(c.consultationDate)}</span>
                      </div>
                      {c.chiefComplaint && <div style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}><strong>Complaint:</strong> {c.chiefComplaint}</div>}
                      {c.treatmentPlan && <div style={{ color: 'var(--primary-700)', marginTop: '0.2rem' }}><strong>Plan:</strong> {c.treatmentPlan}</div>}
                      {c.followUpInstructions && <div style={{ color: 'var(--text-muted)', marginTop: '0.2rem' }}><strong>Follow-up:</strong> {c.followUpInstructions}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 style={{ marginBottom: '0.6rem' }}>Prescriptions ({patientDetails.prescriptions?.length || 0})</h4>
              {!patientDetails.prescriptions || patientDetails.prescriptions.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No prescriptions issued yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {patientDetails.prescriptions.map((pr) => (
                    <div key={pr.id} style={{ padding: '0.75rem 0.95rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{pr.medicationName} ({pr.dosage})</div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{pr.frequency} • {pr.duration} • {pr.instructions}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <StatusBadge status={pr.status || 'ACTIVE'} showDot={false} />
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{formatDate(pr.prescribedAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Quick Consultation Modal */}
      <Modal
        isOpen={Boolean(consultPatient)}
        onClose={() => setConsultPatient(null)}
        title="Start Quick Consultation"
        subtitle={consultPatient ? `${consultPatient.fullName} (${consultPatient.patientCode})` : ''}
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setConsultPatient(null)} disabled={savingConsult}>Cancel</Button>
            <Button type="submit" form="doc-patient-consult-form" variant="primary" size="sm" loading={savingConsult}>
              Save Consultation
            </Button>
          </>
        }
      >
        <form id="doc-patient-consult-form" onSubmit={handleSaveConsultation}>
          <ToastBanner type="error" message={consultError} onDismiss={() => setConsultError('')} />
          <div className="form-group">
            <label className="form-label" htmlFor="pconsult-complaint">Chief Complaint</label>
            <input id="pconsult-complaint" type="text" className="form-input" value={consultForm.chiefComplaint} onChange={(e) => setConsultForm({ ...consultForm, chiefComplaint: e.target.value })} />
          </div>
          <div className="ms-form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="pconsult-diagnosis">Diagnosis *</label>
              <input id="pconsult-diagnosis" type="text" required className="form-input" value={consultForm.diagnosis} onChange={(e) => setConsultForm({ ...consultForm, diagnosis: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="pconsult-status">Status</label>
              <select id="pconsult-status" className="form-select" value={consultForm.status} onChange={(e) => setConsultForm({ ...consultForm, status: e.target.value })}>
                <option value="COMPLETED">Completed</option>
                <option value="IN_PROGRESS">In Progress</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="pconsult-symptoms">Symptoms</label>
            <input id="pconsult-symptoms" type="text" className="form-input" value={consultForm.symptoms} onChange={(e) => setConsultForm({ ...consultForm, symptoms: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="pconsult-notes">Clinical Notes</label>
            <textarea id="pconsult-notes" rows={2} className="form-textarea" value={consultForm.clinicalNotes} onChange={(e) => setConsultForm({ ...consultForm, clinicalNotes: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="pconsult-plan">Treatment Plan</label>
            <textarea id="pconsult-plan" rows={2} className="form-textarea" value={consultForm.treatmentPlan} onChange={(e) => setConsultForm({ ...consultForm, treatmentPlan: e.target.value })} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="pconsult-followup">Follow-Up Instructions</label>
            <input id="pconsult-followup" type="text" className="form-input" value={consultForm.followUpInstructions} onChange={(e) => setConsultForm({ ...consultForm, followUpInstructions: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DoctorPatientsPage;
