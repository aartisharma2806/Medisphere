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
import { PlusIcon, RefreshIcon } from '../../components/common/Icons';

export const DoctorPrescriptionsPage = () => {
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [banner, setBanner] = useState(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [showNewModal, setShowNewModal] = useState(false);
  const [modalError, setModalError] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [rxForm, setRxForm] = useState({
    medicationName: '',
    dosage: '',
    frequency: 'Twice daily after meals',
    duration: '7 days',
    instructions: 'Take with full glass of water.',
  });
  const [issuing, setIssuing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchPrescriptions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await doctorService.getPrescriptions({ search: debouncedSearch });
      setPrescriptions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not retrieve digital prescriptions.');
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
      // Optional selector fetch
    }
  }, [selectedPatientId]);

  useEffect(() => {
    fetchPrescriptions();
    loadPatients();
  }, [fetchPrescriptions, loadPatients]);

  const handleCreatePrescription = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) {
      setModalError('Please select a patient.');
      return;
    }
    if (!rxForm.medicationName.trim() || !rxForm.dosage.trim()) {
      setModalError('Medication name and dosage are required.');
      return;
    }
    setIssuing(true);
    setModalError('');
    try {
      await doctorService.createPrescription({
        patientId: selectedPatientId,
        ...rxForm,
      });
      setShowNewModal(false);
      setRxForm({
        medicationName: '',
        dosage: '',
        frequency: 'Twice daily after meals',
        duration: '7 days',
        instructions: 'Take with full glass of water.',
      });
      setBanner({ type: 'success', message: 'Digital prescription issued and added to patient portal.' });
      await fetchPrescriptions();
    } catch (err) {
      setModalError(err.response?.data?.message || err.message || 'Could not issue prescription.');
    } finally {
      setIssuing(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Pharmacotherapy"
        title="Prescription Management"
        subtitle="Author digital medication orders, dosage regimens, and administration instructions."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={fetchPrescriptions}>
              <RefreshIcon size={15} />
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={() => { setModalError(''); setShowNewModal(true); }}>
              <PlusIcon size={15} />
              Issue New Prescription
            </Button>
          </>
        }
      />

      {banner && <ToastBanner type={banner.type} message={banner.message} onDismiss={() => setBanner(null)} />}

      <div className="filter-bar">
        <div className="filter-group" style={{ width: '100%' }}>
          <div style={{ flex: '1 1 260px' }}>
            <label htmlFor="doc-rx-search" className="form-label">Search Prescriptions</label>
            <input
              id="doc-rx-search"
              type="search"
              className="form-input"
              placeholder="Patient name, patient code, or medication..."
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
        <LoadingSpinner message="Loading digital prescriptions..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchPrescriptions} />
      ) : prescriptions.length === 0 ? (
        <EmptyState title="No prescriptions found" description={search ? `No prescriptions matched "${search}".` : 'No digital prescriptions issued yet.'} />
      ) : (
        <div className="table-responsive">
          <table className="saas-table">
            <thead>
              <tr>
                <th>Prescribed Date</th>
                <th>Patient</th>
                <th>Medication & Dosage</th>
                <th>Frequency</th>
                <th>Duration</th>
                <th>Instructions</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {prescriptions.map((rx) => (
                <tr key={rx.id}>
                  <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>{formatDate(rx.prescribedAt)}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{rx.patientName}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{rx.patientCode}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{rx.medicationName}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--primary-700)', fontWeight: 600 }}>{rx.dosage}</div>
                  </td>
                  <td>{rx.frequency}</td>
                  <td>{rx.duration}</td>
                  <td style={{ color: 'var(--text-secondary)', maxWidth: '220px' }}>{rx.instructions || '—'}</td>
                  <td><StatusBadge status={rx.status || 'ACTIVE'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={showNewModal}
        onClose={() => setShowNewModal(false)}
        title="Issue Medication Prescription"
        subtitle="Authorized physician prescription order"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowNewModal(false)} disabled={issuing}>Cancel</Button>
            <Button type="submit" form="doc-new-rx-form" variant="primary" size="sm" loading={issuing}>
              Issue Prescription
            </Button>
          </>
        }
      >
        <form id="doc-new-rx-form" onSubmit={handleCreatePrescription}>
          <ToastBanner type="error" message={modalError} onDismiss={() => setModalError('')} />
          <div className="form-group">
            <label className="form-label" htmlFor="rx-patient-select">Select Patient *</label>
            <select id="rx-patient-select" className="form-select" value={selectedPatientId} onChange={(e) => setSelectedPatientId(e.target.value)} required>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.fullName} ({p.patientCode})</option>
              ))}
            </select>
          </div>
          <div className="ms-form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="rx-med-name">Medication Name *</label>
              <input id="rx-med-name" type="text" required className="form-input" placeholder="e.g. Amoxicillin" value={rxForm.medicationName} onChange={(e) => setRxForm({ ...rxForm, medicationName: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rx-dosage">Dosage *</label>
              <input id="rx-dosage" type="text" required className="form-input" placeholder="e.g. 500mg" value={rxForm.dosage} onChange={(e) => setRxForm({ ...rxForm, dosage: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rx-freq">Frequency</label>
              <input id="rx-freq" type="text" className="form-input" value={rxForm.frequency} onChange={(e) => setRxForm({ ...rxForm, frequency: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rx-dur">Duration</label>
              <input id="rx-dur" type="text" className="form-input" value={rxForm.duration} onChange={(e) => setRxForm({ ...rxForm, duration: e.target.value })} />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="rx-inst">Patient Instructions</label>
            <textarea id="rx-inst" rows={2} className="form-textarea" value={rxForm.instructions} onChange={(e) => setRxForm({ ...rxForm, instructions: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DoctorPrescriptionsPage;
