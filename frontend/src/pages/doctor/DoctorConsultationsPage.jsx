import React, { useState, useEffect, useCallback } from 'react';
import doctorService from '../../services/doctorService';
import { formatDate } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ToastBanner from '../../components/common/ToastBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { PlusIcon, RefreshIcon } from '../../components/common/Icons';

export const DoctorConsultationsPage = () => {
  const [consultations, setConsultations] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [banner, setBanner] = useState(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [showNewForm, setShowNewForm] = useState(false);
  const [formError, setFormError] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [formData, setFormData] = useState({
    chiefComplaint: '',
    symptoms: '',
    diagnosis: '',
    clinicalNotes: '',
    treatmentPlan: '',
    followUpInstructions: '',
    status: 'COMPLETED',
  });
  const [submitting, setSubmitting] = useState(false);
  const [viewConsultation, setViewConsultation] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchConsultations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await doctorService.getConsultations({ search: debouncedSearch });
      setConsultations(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not retrieve consultation records.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  const loadPatients = useCallback(async () => {
    try {
      const list = await doctorService.getAssignedPatients();
      setPatients(list || []);
      if (list && list.length > 0 && !selectedPatientId) {
        setSelectedPatientId(list[0].id);
      }
    } catch {
      // Optional dropdown fallback
    }
  }, [selectedPatientId]);

  useEffect(() => {
    fetchConsultations();
    loadPatients();
  }, [fetchConsultations, loadPatients]);

  const handleCreateConsultation = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) {
      setFormError('Please select a patient.');
      return;
    }
    if (!formData.diagnosis.trim()) {
      setFormError('Diagnosis is required.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      await doctorService.saveConsultation({
        patientId: selectedPatientId,
        ...formData,
      });
      setShowNewForm(false);
      setFormData({
        chiefComplaint: '',
        symptoms: '',
        diagnosis: '',
        clinicalNotes: '',
        treatmentPlan: '',
        followUpInstructions: '',
        status: 'COMPLETED',
      });
      setBanner({ type: 'success', message: 'Clinical consultation record created successfully.' });
      await fetchConsultations();
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Could not save consultation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Clinical Encounters"
        title="Consultation Management"
        subtitle="Record diagnoses, clinical observations, therapeutic plans, and follow-up directives."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={fetchConsultations}>
              <RefreshIcon size={15} />
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={() => { setFormError(''); setShowNewForm((p) => !p); }}>
              <PlusIcon size={15} />
              {showNewForm ? 'Close Form' : 'Record New Consultation'}
            </Button>
          </>
        }
      />

      {banner && <ToastBanner type={banner.type} message={banner.message} onDismiss={() => setBanner(null)} />}

      {showNewForm && (
        <Card title="New Clinical Consultation Record" subtitle="Author a verified patient consultation record" style={{ marginBottom: '1.35rem' }}>
          <form onSubmit={handleCreateConsultation}>
            <ToastBanner type="error" message={formError} onDismiss={() => setFormError('')} />
            <div className="ms-form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="consult-patient-select">Patient *</label>
                <select id="consult-patient-select" className="form-select" value={selectedPatientId} onChange={(e) => setSelectedPatientId(e.target.value)} required>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>{p.fullName} ({p.patientCode})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="consult-diagnosis">Primary Diagnosis *</label>
                <input id="consult-diagnosis" type="text" required className="form-input" value={formData.diagnosis} onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="consult-complaint">Chief Complaint</label>
                <input id="consult-complaint" type="text" className="form-input" value={formData.chiefComplaint} onChange={(e) => setFormData({ ...formData, chiefComplaint: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="consult-symptoms">Symptoms & Observations</label>
                <input id="consult-symptoms" type="text" className="form-input" value={formData.symptoms} onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="consult-plan">Treatment Plan</label>
              <textarea id="consult-plan" rows={2} className="form-textarea" value={formData.treatmentPlan} onChange={(e) => setFormData({ ...formData, treatmentPlan: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="consult-followup">Follow-Up Instructions</label>
              <input id="consult-followup" type="text" className="form-input" value={formData.followUpInstructions} onChange={(e) => setFormData({ ...formData, followUpInstructions: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'flex-end' }}>
              <Button variant="outline" size="sm" onClick={() => setShowNewForm(false)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting}>Save Consultation</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="filter-bar">
        <div className="filter-group" style={{ width: '100%' }}>
          <div style={{ flex: '1 1 260px' }}>
            <label htmlFor="doc-consult-search" className="form-label">Search Consultations</label>
            <input
              id="doc-consult-search"
              type="search"
              className="form-input"
              placeholder="Search consultations by patient, diagnosis, or complaint..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {search && (
            <div style={{ alignSelf: 'end' }}>
              <Button variant="outline" size="sm" onClick={() => { setSearch(''); setDebouncedSearch(''); }}>Clear</Button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading consultation history..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchConsultations} />
      ) : consultations.length === 0 ? (
        <EmptyState title="No consultation records found" description="Create a consultation record from today's schedule or with the button above." />
      ) : (
        <div className="table-responsive">
          <table className="saas-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Patient</th>
                <th>Diagnosis</th>
                <th>Chief Complaint</th>
                <th>Treatment Plan</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {consultations.map((c) => (
                <tr key={c.id}>
                  <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>{formatDate(c.consultationDate)}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{c.patientName}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{c.patientCode}</div>
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--primary-700)' }}>{c.diagnosis}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{c.chiefComplaint || '—'}</td>
                  <td style={{ color: 'var(--text-secondary)', maxWidth: '240px' }}>{c.treatmentPlan || '—'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <Button variant="outline" size="sm" onClick={() => setViewConsultation(c)}>View Full Notes</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={Boolean(viewConsultation)}
        onClose={() => setViewConsultation(null)}
        title="Consultation Record"
        subtitle={viewConsultation ? `${viewConsultation.patientName} (${viewConsultation.patientCode}) • ${formatDate(viewConsultation.consultationDate)}` : ''}
        size="md"
        footer={<Button variant="primary" size="sm" onClick={() => setViewConsultation(null)}>Close</Button>}
      >
        {viewConsultation && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.9rem' }}>
            <div><strong>Diagnosis:</strong> <span style={{ color: 'var(--primary-700)', fontWeight: 700 }}>{viewConsultation.diagnosis}</span></div>
            <div><strong>Chief Complaint:</strong> {viewConsultation.chiefComplaint || '—'}</div>
            <div><strong>Observed Symptoms:</strong> {viewConsultation.symptoms || '—'}</div>
            <div><strong>Treatment Plan:</strong> {viewConsultation.treatmentPlan || '—'}</div>
            {viewConsultation.clinicalNotes && <div><strong>Clinical Notes:</strong> {viewConsultation.clinicalNotes}</div>}
            <div><strong>Follow-Up Instructions:</strong> {viewConsultation.followUpInstructions || '—'}</div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DoctorConsultationsPage;
