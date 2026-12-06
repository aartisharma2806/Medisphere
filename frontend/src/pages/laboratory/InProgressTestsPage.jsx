import React, { useState, useEffect, useCallback } from 'react';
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
import { ActivityIcon, RefreshIcon, SearchIcon } from '../../components/common/Icons';

export const InProgressTestsPage = () => {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState('');

  const [activeTest, setActiveTest] = useState(null);
  const [resultForm, setResultForm] = useState({
    resultSummary: '',
    normalRange: 'Standard Physiological Interval',
    isAbnormal: false,
    technicianNotes: 'Analyzed on automated laboratory bench analyzer.',
    finalizeReport: true,
  });
  const [formError, setFormError] = useState('');
  const [submittingResults, setSubmittingResults] = useState(false);

  const fetchInProgressTests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await laboratoryService.getTestRequests({
        status: 'IN_PROGRESS',
        search: search.trim(),
      });
      setTests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load active diagnostic bench tests.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchInProgressTests();
  }, [fetchInProgressTests]);

  const handleOpenResultModal = (test) => {
    setFormError('');
    setActiveTest(test);
    setResultForm({
      resultSummary: test.resultSummary || '',
      normalRange: test.normalRange || '4.0 - 11.0 x10^9/L',
      isAbnormal: Boolean(test.isAbnormal),
      technicianNotes: test.technicianNotes || 'Bench run completed with calibration standards verified.',
      finalizeReport: true,
    });
  };

  const handleSaveResults = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!resultForm.resultSummary.trim()) {
      setFormError('Diagnostic result findings are required.');
      return;
    }
    setSubmittingResults(true);
    try {
      await laboratoryService.recordTestResults(activeTest.id, resultForm);
      setToast({
        type: 'success',
        title: 'Results Saved',
        message: `Findings logged for ${activeTest.testName}.`,
      });
      setActiveTest(null);
      await fetchInProgressTests();
    } catch (err) {
      setFormError(err?.response?.data?.message || 'Error recording diagnostic findings.');
    } finally {
      setSubmittingResults(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Tests Currently In Analysis"
        subtitle="Active bench analyzer assays ready for quantitative entry and pathology sign-off."
        actions={
          <Button variant="secondary" size="sm" onClick={fetchInProgressTests} disabled={loading}>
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
            aria-label="Search in-progress tests"
            placeholder="Search patient, assay, or barcode..."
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
            <ErrorState message={error} onRetry={fetchInProgressTests} />
          </div>
        ) : tests.length === 0 ? (
          <EmptyState
            icon={<ActivityIcon size={26} />}
            title="No active bench tests"
            description="Start analysis on collected specimens from the Pending Queue to track active assays here."
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Assay / Panel</th>
                  <th>Patient</th>
                  <th>Barcode</th>
                  <th>Priority</th>
                  <th>Bench Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {tests.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{item.testName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {item.category || 'Clinical'} • {item.specimenType || 'Specimen'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.patientName || `Patient #${item.patientId}`}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.patientCode || 'PAT-REC'}</div>
                    </td>
                    <td>
                      <code style={{ fontSize: '0.78rem', backgroundColor: 'var(--bg-subtle)', padding: '0.2rem 0.45rem', borderRadius: 'var(--radius-sm)' }}>
                        {item.sampleBarcode || 'N/A'}
                      </code>
                    </td>
                    <td>
                      <StatusBadge status={item.priority || 'ROUTINE'} />
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Button variant="primary" size="sm" onClick={() => handleOpenResultModal(item)}>
                        Enter Results
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Results Entry Modal */}
      <Modal
        isOpen={Boolean(activeTest)}
        onClose={() => !submittingResults && setActiveTest(null)}
        title={`Record Test Results: ${activeTest?.testName || ''}`}
        subtitle={`${activeTest?.patientName || ''} (${activeTest?.sampleBarcode || 'Specimen'})`}
        size="md"
      >
        <form onSubmit={handleSaveResults}>
          {formError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {formError}
            </div>
          )}
          <fieldset disabled={submittingResults} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="form-group">
              <label className="form-label">Diagnostic Result Findings *</label>
              <textarea
                rows="3"
                className="form-textarea"
                required
                value={resultForm.resultSummary}
                onChange={(e) => setResultForm({ ...resultForm, resultSummary: e.target.value })}
                placeholder="Enter quantitative readings and diagnostic summary..."
              />
            </div>

            <div className="form-group">
              <label className="form-label">Normal Reference Limits</label>
              <input
                type="text"
                className="form-input"
                value={resultForm.normalRange}
                onChange={(e) => setResultForm({ ...resultForm, normalRange: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Instrumentation / Verification Notes</label>
              <textarea
                rows="2"
                className="form-textarea"
                value={resultForm.technicianNotes}
                onChange={(e) => setResultForm({ ...resultForm, technicianNotes: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.15rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={resultForm.isAbnormal}
                  onChange={(e) => setResultForm({ ...resultForm, isAbnormal: e.target.checked })}
                />
                Mark findings as Abnormal / Out-of-range
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={resultForm.finalizeReport}
                  onChange={(e) => setResultForm({ ...resultForm, finalizeReport: e.target.checked })}
                />
                Finalize and publish report upon save
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setActiveTest(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submittingResults}>
                Save Diagnostic Findings
              </Button>
            </div>
          </fieldset>
        </form>
      </Modal>
    </div>
  );
};

export default InProgressTestsPage;
