import React, { useState, useEffect, useCallback } from 'react';
import laboratoryService from '../../services/laboratoryService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { FlaskIcon, RefreshIcon, SearchIcon } from '../../components/common/Icons';
import { formatDateTime } from '../../utils/formatters';

const CATEGORIES = ['ALL', 'Hematology', 'Biochemistry', 'Microbiology', 'Immunology', 'Urinalysis', 'Pathology'];

export const PendingTestsPage = () => {
  const [pendingTests, setPendingTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [processingId, setProcessingId] = useState(null);

  const fetchPendingTests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await laboratoryService.getTestRequests({
        status: 'SAMPLE_COLLECTED',
        search: search.trim(),
      });
      const collected = (Array.isArray(data) ? data : []).filter(
        (t) => t.sampleStatus === 'COLLECTED' && t.status === 'SAMPLE_COLLECTED'
      );
      setPendingTests(collected);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load pending bench processing queue.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchPendingTests();
  }, [fetchPendingTests]);

  const handleStartAnalysis = async (item) => {
    setProcessingId(item.id);
    setToast(null);
    try {
      await laboratoryService.startAnalysis(item.id);
      setToast({
        type: 'success',
        title: 'Bench Run Started',
        message: `${item.testName} (${item.sampleBarcode || 'Specimen'}) moved to In Progress.`,
      });
      await fetchPendingTests();
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Transfer Failed',
        message: err?.response?.data?.message || 'Error transferring test to bench analysis.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const filtered = pendingTests.filter((t) => {
    if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
    return true;
  });

  return (
    <div>
      <PageHeader
        title="Pending Tests Processing Queue"
        subtitle="Collected and barcoded specimens awaiting automated bench analyzer transfer."
        actions={
          <Button variant="secondary" size="sm" onClick={fetchPendingTests} disabled={loading}>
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
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div className="filter-group" style={{ flex: '1 1 260px' }}>
            <label htmlFor="pend-search" className="form-label" style={{ marginBottom: '0.35rem' }}>Search Specimen or Patient</label>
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
                id="pend-search"
                type="text"
                className="form-input"
                placeholder="Search test name, patient, or barcode..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
              />
            </div>
          </div>

          <div className="filter-group" style={{ minWidth: '185px' }}>
            <label htmlFor="pend-cat" className="form-label" style={{ marginBottom: '0.35rem' }}>Department Category</label>
            <select
              id="pend-cat"
              className="form-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat === 'ALL' ? 'All Categories' : cat}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={5} cols={6} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={fetchPendingTests} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FlaskIcon size={26} />}
            title="No collected specimens pending analysis"
            description="Once specimens are barcoded at intake, they appear here ready for diagnostic runs."
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Test & Category</th>
                  <th>Patient</th>
                  <th>Specimen Barcode</th>
                  <th>Priority</th>
                  <th>Collected At</th>
                  <th style={{ textAlign: 'right' }}>Bench Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const isBusy = processingId === item.id;
                  return (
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
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(item.sampleCollectedAt || item.orderedAt)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Button
                          variant="primary"
                          size="sm"
                          loading={isBusy}
                          onClick={() => handleStartAnalysis(item)}
                        >
                          Start Bench Analysis
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default PendingTestsPage;
