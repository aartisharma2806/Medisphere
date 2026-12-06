import React, { useState, useEffect, useCallback } from 'react';
import laboratoryService from '../../services/laboratoryService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { DocumentIcon, RefreshIcon, SearchIcon } from '../../components/common/Icons';
import { formatDateTime } from '../../utils/formatters';

export const LaboratoryReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await laboratoryService.getCompletedReports(search.trim());
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load verified diagnostic reports archive.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  return (
    <div>
      <PageHeader
        title="Laboratory Reports Archive"
        subtitle={`${reports.length} verified clinical report${reports.length === 1 ? '' : 's'} signed and released for medical charts.`}
        actions={
          <Button variant="secondary" size="sm" onClick={fetchReports} disabled={loading}>
            <RefreshIcon size={15} />
            Refresh Archive
          </Button>
        }
      />

      <Card style={{ marginBottom: '1.25rem' }}>
        <div style={{ position: 'relative', maxWidth: '480px' }}>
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
            aria-label="Search reports archive"
            placeholder="Search by patient name, test name, or specimen barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>
      </Card>

      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={6} cols={6} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={fetchReports} />
          </div>
        ) : reports.length === 0 ? (
          <EmptyState
            icon={<DocumentIcon size={26} />}
            title="No verified diagnostic reports found"
            description="Finalized laboratory reports appear here automatically once signed off."
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Report ID / Assay</th>
                  <th>Patient</th>
                  <th>Specimen Barcode</th>
                  <th>Evaluation</th>
                  <th>Issued Timestamp</th>
                  <th style={{ textAlign: 'right' }}>Document</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => {
                  const shortId = String(r.id || '').slice(0, 8).toUpperCase();
                  return (
                    <tr key={r.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{r.testName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                          REP-{shortId || '0000'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.patientName || `Patient #${r.patientId}`}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.patientCode || 'PAT-REC'}</div>
                      </td>
                      <td>
                        <code style={{ fontSize: '0.78rem', backgroundColor: 'var(--bg-subtle)', padding: '0.2rem 0.45rem', borderRadius: 'var(--radius-sm)' }}>
                          {r.sampleBarcode || 'N/A'}
                        </code>
                      </td>
                      <td>
                        <StatusBadge
                          status={r.isAbnormal ? 'DANGER' : 'COMPLETED'}
                          label={r.isAbnormal ? 'ABNORMAL' : 'NORMAL'}
                        />
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(r.finalizedAt || r.orderedAt)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Button variant="primary" size="sm" onClick={() => setSelectedReport(r)}>
                          Open Report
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

      {/* Official Clinical Diagnostic Document Preview Modal */}
      <Modal
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title="Official Clinical Diagnostic Report"
        subtitle={
          selectedReport
            ? `REP-${String(selectedReport.id || '').slice(0, 8).toUpperCase()} • ${selectedReport.testName}`
            : ''
        }
        size="lg"
        footer={
          <div className="no-print" style={{ display: 'flex', gap: '0.625rem', justifyContent: 'flex-end', width: '100%' }}>
            <Button variant="primary" size="sm" onClick={() => window.print()}>
              Print Diagnostic Report
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setSelectedReport(null)}>
              Close
            </Button>
          </div>
        }
      >
        {selectedReport && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Hospital Diagnostic Letterhead */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '0.75rem',
                paddingBottom: '1rem',
                borderBottom: '2px solid var(--navy-900)',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--navy-900)' }}>
                  MediSphere Hospital System
                </h3>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginTop: '0.15rem' }}>
                  Department of Pathology &amp; Clinical Diagnostics
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--primary-700)' }}>
                  DIAGNOSTIC REPORT
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                  REP-{String(selectedReport.id || '').slice(0, 8).toUpperCase()}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Issued: {formatDateTime(selectedReport.finalizedAt || selectedReport.orderedAt)}
                </div>
              </div>
            </div>

            {/* Patient & Specimen Details */}
            <div className="ms-form-grid-2" style={{ gap: '0.85rem', fontSize: '0.86rem' }}>
              <div style={{ padding: '0.9rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                  Patient Information
                </div>
                <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                  {selectedReport.patientName || `Patient #${selectedReport.patientId}`}
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  Patient Code: <strong>{selectedReport.patientCode || 'PAT-REC'}</strong>
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  Ordering Physician: <strong>{selectedReport.doctorName || 'Attending Physician'}</strong>
                </div>
              </div>

              <div style={{ padding: '0.9rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                  Specimen Metadata
                </div>
                <div style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-main)' }}>
                  Barcode: {selectedReport.sampleBarcode || 'N/A'}
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  Specimen: <strong>{selectedReport.specimenType || 'Venous Blood'}</strong>
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  Collected: {formatDateTime(selectedReport.sampleCollectedAt || selectedReport.orderedAt)}
                </div>
              </div>
            </div>

            {/* Results Table */}
            <div className="table-responsive">
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Analyte / Test</th>
                    <th>Observed Finding</th>
                    <th>Reference Limits</th>
                    <th>Flag</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ fontWeight: 700 }}>{selectedReport.testName}</td>
                    <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                      {selectedReport.resultSummary || 'Normal evaluation completed.'}
                    </td>
                    <td>{selectedReport.normalRange || 'Standard Physiological Limits'}</td>
                    <td>
                      <StatusBadge
                        status={selectedReport.isAbnormal ? 'DANGER' : 'COMPLETED'}
                        label={selectedReport.isAbnormal ? 'ABNORMAL' : 'NORMAL'}
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Methodology */}
            <div style={{ padding: '0.85rem 1rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                Instrumentation &amp; Methodological Notes
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {selectedReport.technicianNotes || 'Automated calibrated testing performed with validated reagents and laboratory standards.'}
              </div>
            </div>

            {/* Signatory Footer */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                flexWrap: 'wrap',
                gap: '1rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-color)',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Electronic Signatory
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--text-main)', marginTop: '0.2rem' }}>
                  {selectedReport.finalizedBy || 'Verified Laboratory Signatory'}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Clinical Pathology &amp; Diagnostics • MediSphere Hospital
                </div>
              </div>

              <div style={{ textAlign: 'right', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Official Electronic Health Record Document
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LaboratoryReportsPage;
