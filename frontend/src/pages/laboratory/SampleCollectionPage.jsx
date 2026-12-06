import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import laboratoryService from '../../services/laboratoryService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { FlaskIcon, RefreshIcon, SearchIcon } from '../../components/common/Icons';

const SPECIMEN_TYPES = [
  'Blood (EDTA / Lavender Top)',
  'Blood (SST / Gold Top)',
  'Blood (Sodium Citrate / Light Blue)',
  'Urine (Clean Catch Container)',
  'Nasopharyngeal Swab',
  'Tissue Biopsy / Formalin',
  'Cerebrospinal Fluid (Sterile Tube)',
];

const REJECTION_REASONS = [
  { value: 'INSUFFICIENT_VOLUME', label: 'Insufficient Specimen Volume' },
  { value: 'HEMOLYZED', label: 'Sample Hemolyzed' },
  { value: 'CLOTTED', label: 'Clotted Sample in Anticoagulant Tube' },
  { value: 'UNLABELED', label: 'Unlabeled or Mismatched Container' },
  { value: 'EXPIRED_CONTAINER', label: 'Compromised / Expired Transport Tube' },
];

export const SampleCollectionPage = () => {
  const { user, profile } = useAuth();
  const staffName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ''}`.trim()
    : user?.email || 'Lab Phlebotomist';

  const [samples, setSamples] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState('');

  const [collectTarget, setCollectTarget] = useState(null);
  const [collectForm, setCollectForm] = useState({
    sampleBarcode: '',
    specimenType: SPECIMEN_TYPES[0],
    notes: 'Venipuncture successful; no hemolysis observed.',
    collectedBy: staffName,
  });
  const [collectError, setCollectError] = useState('');
  const [submittingCollect, setSubmittingCollect] = useState(false);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectForm, setRejectForm] = useState({
    reason: 'INSUFFICIENT_VOLUME',
    notes: 'Specimen quantity is insufficient for panel testing. Recollection required.',
  });
  const [rejectError, setRejectError] = useState('');
  const [submittingReject, setSubmittingReject] = useState(false);

  const fetchCollectionQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await laboratoryService.getTestRequests({
        status: 'ORDERED',
        search: search.trim(),
      });
      const pending = (Array.isArray(data) ? data : []).filter(
        (item) => item.sampleStatus !== 'COLLECTED'
      );
      setSamples(pending);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load sample collection queue.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchCollectionQueue();
  }, [fetchCollectionQueue]);

  const handleOpenCollectModal = (sample) => {
    const generatedBarcode = `MED-LAB-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    setCollectError('');
    setCollectTarget(sample);
    setCollectForm({
      sampleBarcode: sample.sampleBarcode || generatedBarcode,
      specimenType: sample.specimenType || SPECIMEN_TYPES[0],
      notes: 'Sample integrity verified; optimal container.',
      collectedBy: staffName,
    });
  };

  const handleCollectSubmit = async (e) => {
    e.preventDefault();
    setCollectError('');
    if (!collectForm.sampleBarcode.trim()) {
      setCollectError('Sample barcode is required.');
      return;
    }
    setSubmittingCollect(true);
    try {
      await laboratoryService.collectSample(collectTarget.id, collectForm);
      setToast({
        type: 'success',
        title: 'Specimen Collected',
        message: `Barcode ${collectForm.sampleBarcode} transferred to bench queue.`,
      });
      setCollectTarget(null);
      await fetchCollectionQueue();
    } catch (err) {
      setCollectError(err?.response?.data?.message || 'Error recording specimen collection.');
    } finally {
      setSubmittingCollect(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    setRejectError('');
    setSubmittingReject(true);
    try {
      await laboratoryService.rejectSample(rejectTarget.id, rejectForm);
      setToast({
        type: 'warning',
        title: 'Specimen Rejected',
        message: `Rejection logged for ${rejectTarget.testName}.`,
      });
      setRejectTarget(null);
      await fetchCollectionQueue();
    } catch (err) {
      setRejectError(err?.response?.data?.message || 'Error recording sample rejection.');
    } finally {
      setSubmittingReject(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Specimen Intake & Phlebotomy Queue"
        subtitle="Verify patient identity, assign sterile container barcodes, or reject compromised samples."
        actions={
          <Button variant="secondary" size="sm" onClick={fetchCollectionQueue} disabled={loading}>
            <RefreshIcon size={15} />
            Refresh Queue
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

      <Card style={{ marginBottom: '1.25rem' }}>
        <div style={{ position: 'relative', maxWidth: '460px' }}>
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
            type="text"
            className="form-input"
            aria-label="Search pending collection queue"
            placeholder="Search patient name, code, or test..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>
      </Card>

      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={5} cols={6} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={fetchCollectionQueue} />
          </div>
        ) : samples.length === 0 ? (
          <EmptyState
            icon={<FlaskIcon size={26} />}
            title="Phlebotomy intake queue is clear"
            description="All requested tests currently have specimens collected."
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Test & Required Tube</th>
                  <th>Patient</th>
                  <th>Priority</th>
                  <th>Ordering Physician</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {samples.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{item.testName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {item.specimenType || 'Venous Blood'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.patientName || `Patient #${item.patientId}`}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.patientCode || 'PAT-REC'}</div>
                    </td>
                    <td>
                      <StatusBadge status={item.priority || 'ROUTINE'} />
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {item.doctorName || 'Attending Physician'}
                    </td>
                    <td>
                      <StatusBadge status="PENDING" label="Awaiting Intake" />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                        <Button variant="primary" size="sm" onClick={() => handleOpenCollectModal(item)}>
                          Collect
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setRejectError('');
                            setRejectTarget(item);
                          }}
                        >
                          Reject
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Collect Modal */}
      <Modal
        isOpen={Boolean(collectTarget)}
        onClose={() => !submittingCollect && setCollectTarget(null)}
        title={`Collect Specimen: ${collectTarget?.testName || ''}`}
        subtitle={collectTarget?.patientName || ''}
        size="sm"
      >
        <form onSubmit={handleCollectSubmit}>
          {collectError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {collectError}
            </div>
          )}
          <fieldset disabled={submittingCollect} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="form-group">
              <label className="form-label">Sample Barcode *</label>
              <input
                type="text"
                className="form-input"
                required
                value={collectForm.sampleBarcode}
                onChange={(e) => setCollectForm({ ...collectForm, sampleBarcode: e.target.value })}
                style={{ fontFamily: 'monospace' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Specimen Container</label>
              <select
                className="form-select"
                value={collectForm.specimenType}
                onChange={(e) => setCollectForm({ ...collectForm, specimenType: e.target.value })}
              >
                {SPECIMEN_TYPES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
                {collectForm.specimenType && !SPECIMEN_TYPES.includes(collectForm.specimenType) && (
                  <option value={collectForm.specimenType}>{collectForm.specimenType}</option>
                )}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Collected By</label>
              <input
                type="text"
                className="form-input"
                value={collectForm.collectedBy}
                onChange={(e) => setCollectForm({ ...collectForm, collectedBy: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Intake Notes</label>
              <textarea
                rows="2"
                className="form-textarea"
                value={collectForm.notes}
                onChange={(e) => setCollectForm({ ...collectForm, notes: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setCollectTarget(null)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm" loading={submittingCollect}>Confirm Intake</Button>
            </div>
          </fieldset>
        </form>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => !submittingReject && setRejectTarget(null)}
        title={`Reject Specimen: ${rejectTarget?.testName || ''}`}
        subtitle="Flag sample compromise so the ordering clinic is notified for recollection."
        size="sm"
      >
        <form onSubmit={handleRejectSubmit}>
          {rejectError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {rejectError}
            </div>
          )}
          <fieldset disabled={submittingReject} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="form-group">
              <label className="form-label">Rejection Reason *</label>
              <select
                className="form-select"
                value={rejectForm.reason}
                onChange={(e) => setRejectForm({ ...rejectForm, reason: e.target.value })}
              >
                {REJECTION_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Pathology Handover Notes</label>
              <textarea
                rows="3"
                className="form-textarea"
                required
                value={rejectForm.notes}
                onChange={(e) => setRejectForm({ ...rejectForm, notes: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <Button type="submit" variant="danger-solid" size="sm" loading={submittingReject}>Reject Sample</Button>
            </div>
          </fieldset>
        </form>
      </Modal>
    </div>
  );
};

export default SampleCollectionPage;
