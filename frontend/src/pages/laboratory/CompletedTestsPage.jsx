import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import laboratoryService from '../../services/laboratoryService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { CheckCircleIcon, ClockIcon, DocumentIcon, SearchIcon } from '../../components/common/Icons';
import { formatDateTime } from '../../utils/formatters';

export const CompletedTestsPage = () => {
  const { profile } = useAuth();
  const [completedTests, setCompletedTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [search, setSearch] = useState('');
  const [filterAbnormal, setFilterAbnormal] = useState('ALL');
  const [filterSignoff, setFilterSignoff] = useState('ALL');

  const [viewingTest, setViewingTest] = useState(null);
  const [confirmFinalizeItem, setConfirmFinalizeItem] = useState(null);
  const [finalizingId, setFinalizingId] = useState(null);

  const fetchCompleted = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [completedData, inProgressData] = await Promise.all([
        laboratoryService.getTestRequests({ status: 'COMPLETED', search: search.trim() }),
        laboratoryService.getTestRequests({ status: 'IN_PROGRESS', search: search.trim() }),
      ]);
      const awaitingFinalization = (Array.isArray(inProgressData) ? inProgressData : []).filter(
        (t) => t.resultSummary && t.resultSummary.trim().length > 0 && !t.finalizedAt
      );
      setCompletedTests([...awaitingFinalization, ...(Array.isArray(completedData) ? completedData : [])]);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load completed diagnostic test records.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchCompleted();
  }, [fetchCompleted]);

  const handleConfirmFinalize = async () => {
    if (!confirmFinalizeItem) return;
    setFinalizingId(confirmFinalizeItem.id);
    setToast(null);
    try {
      const signerName = profile?.firstName
        ? `${profile.firstName} ${profile.lastName || ''}`.trim()
        : '';
      await laboratoryService.finalizeReport(confirmFinalizeItem.id, signerName);
      setToast({
        type: 'success',
        title: 'Report Finalized & Locked',
        message: `${confirmFinalizeItem.testName} signed off and published to clinical charts.`,
      });
      setConfirmFinalizeItem(null);
      await fetchCompleted();
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Finalization Failed',
        message: err?.response?.data?.message || 'Error verifying and finalizing diagnostic report.',
      });
    } finally {
      setFinalizingId(null);
    }
  };

  const pendingFinalizationCount = completedTests.filter((t) => !t.finalizedAt).length;
  const finalizedCount = completedTests.filter((t) => Boolean(t.finalizedAt)).length;

  const filtered = completedTests.filter((t) => {
    if (filterAbnormal === 'ABNORMAL' && !t.isAbnormal) return false;
    if (filterAbnormal === 'NORMAL' && t.isAbnormal) return false;
    if (filterSignoff === 'PENDING_SIGNOFF' && t.finalizedAt) return false;
    if (filterSignoff === 'FINALIZED' && !t.finalizedAt) return false;
    return true;
  });

  return (
    <div>
      <PageHeader
        title="Completed Diagnostic Investigations"
        subtitle="Review completed laboratory assays awaiting final clinical sign-off and release."
        actions={
          <Link to="/laboratory/reports">
            <Button variant="secondary" size="sm">
              <DocumentIcon size={15} />
              Reports Archive
            </Button>
          </Link>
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

      {/* Summary KPIs */}
      <div className="ms-kpi-grid">
        <StatCard
          title="Pending Finalization"
          value={pendingFinalizationCount}
          subtitle="Awaiting lock & signature"
          icon={<ClockIcon size={20} />}
          tone="warning"
        />
        <StatCard
          title="Verified & Finalized"
          value={finalizedCount}
          subtitle="Released to attending doctors"
          icon={<CheckCircleIcon size={20} />}
          tone="teal"
        />
      </div>

      {/* Filters */}
      <Card style={{ marginBottom: '1.25rem' }}>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div className="filter-group" style={{ flex: '1 1 250px' }}>
            <label htmlFor="comp-search" className="form-label" style={{ marginBottom: '0.35rem' }}>Search Records</label>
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
                id="comp-search"
                type="text"
                className="form-input"
                placeholder="Search test name, patient, or barcode..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
              />
            </div>
          </div>

          <div className="filter-group" style={{ minWidth: '170px' }}>
            <label htmlFor="comp-abn" className="form-label" style={{ marginBottom: '0.35rem' }}>Result Evaluation</label>
            <select
              id="comp-abn"
              className="form-select"
              value={filterAbnormal}
              onChange={(e) => setFilterAbnormal(e.target.value)}
            >
              <option value="ALL">All Evaluations</option>
              <option value="NORMAL">Normal Only</option>
              <option value="ABNORMAL">Abnormal Flagged</option>
            </select>
          </div>

          <div className="filter-group" style={{ minWidth: '175px' }}>
            <label htmlFor="comp-signoff" className="form-label" style={{ marginBottom: '0.35rem' }}>Sign-off Stage</label>
            <select
              id="comp-signoff"
              className="form-select"
              value={filterSignoff}
              onChange={(e) => setFilterSignoff(e.target.value)}
            >
              <option value="ALL">All Stages</option>
              <option value="PENDING_SIGNOFF">Pending Sign-off</option>
              <option value="FINALIZED">Verified & Finalized</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={6} cols={6} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={fetchCompleted} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<CheckCircleIcon size={26} />}
            title="No completed tests found"
            description="Recorded laboratory results matching your filters appear here."
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Assay & Barcode</th>
                  <th>Patient</th>
                  <th>Findings Summary</th>
                  <th>Evaluation</th>
                  <th>Sign-off</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const isFinalized = Boolean(item.finalizedAt);
                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{item.testName}</div>
                        <code style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {item.sampleBarcode || 'No barcode'}
                        </code>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{item.patientName || `Patient #${item.patientId}`}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.patientCode || 'PAT-REC'}</div>
                      </td>
                      <td style={{ maxWidth: '240px' }}>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.resultSummary || 'Logged'}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          Ref: {item.normalRange || 'Standard'}
                        </div>
                      </td>
                      <td>
                        <StatusBadge
                          status={item.isAbnormal ? 'DANGER' : 'COMPLETED'}
                          label={item.isAbnormal ? 'ABNORMAL' : 'NORMAL'}
                        />
                      </td>
                      <td>
                        {isFinalized ? (
                          <div>
                            <StatusBadge status="COMPLETED" label="Finalized" />
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                              {item.finalizedBy || 'Verified Signatory'}
                            </div>
                          </div>
                        ) : (
                          <StatusBadge status="PENDING" label="Pending Sign-off" />
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <Button variant="secondary" size="sm" onClick={() => setViewingTest(item)}>
                            Inspect
                          </Button>
                          {!isFinalized && (
                            <Button
                              variant="primary"
                              size="sm"
                              loading={finalizingId === item.id}
                              onClick={() => setConfirmFinalizeItem(item)}
                            >
                              Finalize & Lock
                            </Button>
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

      {/* Inspect Assay Modal */}
      <Modal
        isOpen={Boolean(viewingTest)}
        onClose={() => setViewingTest(null)}
        title={viewingTest?.testName || 'Assay Investigation'}
        subtitle={`${viewingTest?.patientName || ''} (${viewingTest?.patientCode || ''})`}
        size="md"
        footer={
          <Button variant="primary" size="sm" onClick={() => setViewingTest(null)}>Close</Button>
        }
      >
        {viewingTest && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.88rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <StatusBadge
                status={viewingTest.isAbnormal ? 'DANGER' : 'COMPLETED'}
                label={viewingTest.isAbnormal ? 'ABNORMAL FINDING' : 'NORMAL RANGE'}
              />
              <StatusBadge
                status={viewingTest.finalizedAt ? 'COMPLETED' : 'PENDING'}
                label={viewingTest.finalizedAt ? 'Verified & Signed' : 'Awaiting Sign-off'}
              />
            </div>

            <div style={{ padding: '0.9rem', backgroundColor: '#F0FDFA', border: '1px solid #CCFBF1', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary-800)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                Result Summary
              </div>
              <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                {viewingTest.resultSummary || 'No summary logged.'}
              </div>
            </div>

            <div className="ms-form-grid-2">
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Normal Reference Limits</div>
                <div style={{ fontWeight: 600 }}>{viewingTest.normalRange || 'Standard Limits'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Specimen Barcode</div>
                <code style={{ fontWeight: 600 }}>{viewingTest.sampleBarcode || 'N/A'}</code>
              </div>
            </div>

            {viewingTest.technicianNotes && (
              <div style={{ padding: '0.85rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                  Technician Notes
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>{viewingTest.technicianNotes}</div>
              </div>
            )}

            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Finalized: {viewingTest.finalizedAt ? `${formatDateTime(viewingTest.finalizedAt)} by ${viewingTest.finalizedBy || 'Authorized Signatory'}` : 'Not finalized yet'}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmFinalizeItem)}
        onClose={() => !finalizingId && setConfirmFinalizeItem(null)}
        onConfirm={handleConfirmFinalize}
        title="Finalize & Lock Diagnostic Report?"
        message={`Signing off "${confirmFinalizeItem?.testName || ''}" permanently locks the clinical record and releases it to the attending physician and patient chart.`}
        confirmText="Finalize & Release"
        variant="primary"
        loading={Boolean(finalizingId)}
      />
    </div>
  );
};

export default CompletedTestsPage;
