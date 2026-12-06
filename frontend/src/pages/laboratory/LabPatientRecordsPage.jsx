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
import { UsersIcon, RefreshIcon, SearchIcon } from '../../components/common/Icons';
import { formatDate } from '../../utils/formatters';

export const LabPatientRecordsPage = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await laboratoryService.getPatients(search.trim());
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load diagnostic patient records.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const handleOpenHistory = async (patient) => {
    setSelectedPatient(patient);
    setLoadingHistory(true);
    setHistoryError('');
    setHistory([]);
    try {
      const data = await laboratoryService.getPatientHistory(patient.id);
      setHistory(Array.isArray(data) ? data : []);
    } catch (err) {
      setHistoryError(err.response?.data?.message || 'Unable to retrieve diagnostic timeline for this patient.');
    } finally {
      setLoadingHistory(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Patient Diagnostic Directory"
        subtitle={`${patients.length} patient${patients.length === 1 ? '' : 's'} with diagnostic order histories scoped to laboratory records.`}
        actions={
          <Button variant="secondary" size="sm" onClick={fetchPatients} disabled={loading}>
            <RefreshIcon size={15} />
            Refresh
          </Button>
        }
      />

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
            aria-label="Search patient records"
            placeholder="Search by patient name, patient code, or phone..."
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
            <ErrorState message={error} onRetry={fetchPatients} />
          </div>
        ) : patients.length === 0 ? (
          <EmptyState
            icon={<UsersIcon size={26} />}
            title="No patient diagnostic records found"
            description="Patients with laboratory orders will appear here."
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Patient Name &amp; Contact</th>
                  <th>Patient Code</th>
                  <th>Demographics</th>
                  <th>Test Orders</th>
                  <th>Flag Summary</th>
                  <th>Last Order</th>
                  <th style={{ textAlign: 'right' }}>History</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((pat) => (
                  <tr key={pat.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{pat.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{pat.phone || 'No phone'}</div>
                    </td>
                    <td>
                      <code style={{ fontWeight: 700, fontSize: '0.78rem', backgroundColor: 'var(--bg-subtle)', padding: '0.2rem 0.45rem', borderRadius: 'var(--radius-sm)' }}>
                        {pat.patientCode || `ID #${pat.id}`}
                      </code>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {pat.gender ? `${pat.gender}, ` : ''}{pat.age != null ? `${pat.age} yrs` : 'Age N/A'}
                    </td>
                    <td>
                      <strong style={{ color: 'var(--text-main)' }}>{pat.totalTestsCount ?? 0}</strong>{' '}
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>orders</span>
                    </td>
                    <td>
                      {(pat.abnormalTestsCount ?? 0) > 0 ? (
                        <StatusBadge status="DANGER" label={`${pat.abnormalTestsCount} Abnormal`} />
                      ) : (
                        <StatusBadge status="COMPLETED" label="All Normal" />
                      )}
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {formatDate(pat.lastTestDate)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Button variant="primary" size="sm" onClick={() => handleOpenHistory(pat)}>
                        Lab History
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Diagnostic Timeline Modal */}
      <Modal
        isOpen={Boolean(selectedPatient)}
        onClose={() => setSelectedPatient(null)}
        title={`Diagnostic Timeline: ${selectedPatient?.name || ''}`}
        subtitle={selectedPatient?.patientCode ? `Code: ${selectedPatient.patientCode}` : ''}
        size="lg"
        footer={
          <Button variant="primary" size="sm" onClick={() => setSelectedPatient(null)}>
            Close Directory
          </Button>
        }
      >
        {loadingHistory ? (
          <TableSkeleton rows={3} cols={3} />
        ) : historyError ? (
          <ErrorState
            message={historyError}
            onRetry={() => selectedPatient && handleOpenHistory(selectedPatient)}
          />
        ) : history.length === 0 ? (
          <EmptyState
            title="No diagnostic history found"
            description="No completed or historical laboratory reports exist for this patient."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {history.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: '0.95rem 1.1rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-light)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <strong style={{ color: 'var(--text-main)', fontSize: '0.94rem' }}>{item.testName}</strong>
                  <StatusBadge
                    status={item.isAbnormal ? 'DANGER' : 'COMPLETED'}
                    label={item.isAbnormal ? 'ABNORMAL' : 'NORMAL'}
                  />
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  <strong>Findings:</strong> {item.resultSummary || 'Report logged.'}
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    fontSize: '0.76rem',
                    color: 'var(--text-muted)',
                    marginTop: '0.2rem',
                  }}
                >
                  <span>Barcode: <code>{item.sampleBarcode || 'N/A'}</code></span>
                  <span>Reference: {item.normalRange || 'Standard'}</span>
                  <span>{formatDate(item.orderedAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LabPatientRecordsPage;
