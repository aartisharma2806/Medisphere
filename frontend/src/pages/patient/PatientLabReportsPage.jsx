import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import patientService from '../../services/patientService';
import { formatDateTime } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { DocumentIcon, FlaskIcon, RefreshIcon } from '../../components/common/Icons';

export const PatientLabReportsPage = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDiagnosticSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await patientService.getDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load your diagnostic summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDiagnosticSummary();
  }, [loadDiagnosticSummary]);

  const labActivities = (dashboard?.recentActivities || []).filter(
    (act) => String(act.type || '').toUpperCase() === 'LAB_REPORT'
  );
  const reportCount = dashboard?.availableLabReportsCount ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Diagnostics"
        title="Laboratory & Diagnostic Reports"
        subtitle="Track recorded diagnostic orders and access physician-reviewed findings."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={loadDiagnosticSummary}>
              <RefreshIcon size={15} />
              Refresh
            </Button>
            <Link to="/patient/medical-records" className="btn btn-primary btn-sm">
              <DocumentIcon size={15} />
              View Medical Records
            </Link>
          </>
        }
      />

      {loading ? (
        <LoadingSpinner message="Checking your diagnostic test status..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadDiagnosticSummary} />
      ) : (
        <>
          <div className="ms-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
            <StatCard
              label="Available Diagnostic Reports"
              value={reportCount}
              sublabel="Recorded in hospital database"
              tone="teal"
              icon={<FlaskIcon />}
            />
            <StatCard
              label="Recent Lab Updates"
              value={labActivities.length}
              sublabel="Included in recent timeline"
              tone="navy"
              icon={<DocumentIcon />}
            />
          </div>

          <Card title="Recent Laboratory Activity" subtitle="Latest diagnostic events linked to your patient chart">
            {labActivities.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {labActivities.map((act, idx) => (
                  <div
                    key={act.id || idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                      padding: '0.85rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-page)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{act.title}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                        {act.description}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(act.timestamp)}
                      </span>
                      <StatusBadge status={act.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<FlaskIcon size={22} />}
                title={reportCount > 0 ? `${reportCount} diagnostic panel(s) recorded` : 'No recent laboratory reports'}
                description="Full verified pathology printouts and clinical interpretations are reviewed with your attending physician during consultations and summarized in Medical Records."
                action={
                  <>
                    <Link to="/patient/medical-records" className="btn btn-primary btn-sm">
                      Open Medical Records
                    </Link>
                    <Link to="/patient/appointments" className="btn btn-outline btn-sm">
                      My Appointments
                    </Link>
                  </>
                }
              />
            )}
          </Card>
        </>
      )}
    </div>
  );
};

export default PatientLabReportsPage;
