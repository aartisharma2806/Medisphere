import React, { useState, useEffect, useCallback } from 'react';
import { doctorService } from '../../services/doctorService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { FlaskIcon, RefreshIcon, SearchIcon } from '../../components/common/Icons';
import { formatDate, formatDateTime } from '../../utils/formatters';

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'IN_ANALYSIS', label: 'In Analysis' },
  { value: 'SAMPLE_COLLECTED', label: 'Sample Collected' },
  { value: 'ORDERED', label: 'Ordered' },
];

const DoctorLabReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await doctorService.getLabReports({ search: debouncedSearch, status });
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load diagnostic laboratory reports.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const hasFilters = Boolean(searchInput.trim()) || status !== 'ALL';

  return (
    <div>
      <PageHeader
        title="Laboratory Reports"
        subtitle="Track diagnostic test requests, specimens, and verified laboratory results for your patients."
        actions={
          <Button variant="secondary" size="sm" onClick={fetchReports} disabled={loading}>
            <RefreshIcon size={15} />
            Refresh
          </Button>
        }
      />

      {/* Filter Toolbar */}
      <Card style={{ marginBottom: '1.25rem' }}>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div className="filter-group" style={{ flex: '1 1 260px' }}>
            <label htmlFor="doc-lab-search" className="form-label" style={{ marginBottom: '0.35rem' }}>
              Search Patient or Test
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
                id="doc-lab-search"
                type="text"
                className="form-input"
                placeholder="Search by test name, patient name, or code..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
              />
            </div>
          </div>

          <div className="filter-group" style={{ minWidth: '180px' }}>
            <label htmlFor="doc-lab-status" className="form-label" style={{ marginBottom: '0.35rem' }}>
              Report Status
            </label>
            <select
              id="doc-lab-status"
              className="form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUS_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedSearch('');
                  setStatus('ALL');
                }}
              >
                Clear Filters
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Reports Data Table */}
      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={5} cols={6} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={fetchReports} />
          </div>
        ) : reports.length === 0 ? (
          <EmptyState
            icon={<FlaskIcon size={26} />}
            title="No diagnostic reports found"
            description={
              hasFilters
                ? 'No laboratory reports match your current search or status filter.'
                : 'Diagnostic reports ordered during your patient consultations will appear here.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchInput('');
                    setStatus('ALL');
                  }}
                >
                  Reset Filters
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Test Name</th>
                  <th>Patient</th>
                  <th>Category / Specimen</th>
                  <th>Ordered Date</th>
                  <th>Status</th>
                  <th>Result Summary</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        {report.testName || 'Diagnostic Test'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                        {report.patientName || 'Patient'}
                      </div>
                      {report.patientCode && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {report.patientCode}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>
                        {report.category || 'General'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {report.specimenType || 'Standard Specimen'}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                      {formatDate(report.orderedAt)}
                    </td>
                    <td>
                      <StatusBadge status={report.status} />
                    </td>
                    <td style={{ maxWidth: '240px' }}>
                      <div
                        style={{
                          fontSize: '0.82rem',
                          color: report.resultSummary ? 'var(--text-main)' : 'var(--text-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {report.resultSummary || 'Awaiting laboratory verification'}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedReport(report)}
                      >
                        Inspect Report
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Diagnostic Report Modal */}
      <Modal
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={selectedReport?.testName || 'Diagnostic Laboratory Report'}
        subtitle={
          selectedReport
            ? `${selectedReport.patientName || 'Patient'}${selectedReport.patientCode ? ` (${selectedReport.patientCode})` : ''}`
            : ''
        }
        size="md"
        footer={
          <div style={{ display: 'flex', gap: '0.625rem', justifyContent: 'flex-end', width: '100%' }}>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              Print Report
            </Button>
            <Button variant="primary" size="sm" onClick={() => setSelectedReport(null)}>
              Close
            </Button>
          </div>
        }
      >
        {selectedReport && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                padding: '0.85rem 1rem',
                backgroundColor: 'var(--bg-subtle)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-light)',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Current Status
                </div>
                <div style={{ marginTop: '0.25rem' }}>
                  <StatusBadge status={selectedReport.status} />
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Ordered Timestamp
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '0.25rem' }}>
                  {formatDateTime(selectedReport.orderedAt)}
                </div>
              </div>
            </div>

            <div className="ms-form-grid-2">
              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Category
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                  {selectedReport.category || 'General Diagnostics'}
                </div>
              </div>
              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Specimen Type
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                  {selectedReport.specimenType || 'Standard Specimen'}
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: '#F0FDFA',
                border: '1px solid #CCFBF1',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary-800)', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                Verified Finding / Result Summary
              </div>
              <div style={{ fontSize: '0.92rem', color: 'var(--text-main)', lineHeight: 1.55, fontWeight: 500 }}>
                {selectedReport.resultSummary || 'Analysis in progress. Final findings have not yet been posted.'}
              </div>
            </div>

            {selectedReport.normalRange && (
              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                  Reference Normal Range
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-main)' }}>
                  {selectedReport.normalRange}
                </div>
              </div>
            )}

            {selectedReport.notes && (
              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                  Laboratory Pathologist Notes
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {selectedReport.notes}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DoctorLabReportsPage;
