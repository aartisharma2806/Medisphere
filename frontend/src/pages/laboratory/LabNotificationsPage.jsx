import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import laboratoryService from '../../services/laboratoryService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { BellIcon, RefreshIcon, AlertTriangleIcon } from '../../components/common/Icons';
import { formatDateTime } from '../../utils/formatters';

export const LabNotificationsPage = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('ALL');

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await laboratoryService.getNotifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load laboratory operational notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const filtered = notifications.filter((n) => {
    const sev = (n.severity || '').toUpperCase();
    if (filterSeverity === 'ALL') return true;
    if (filterSeverity === 'CRITICAL') return sev === 'CRITICAL' || sev === 'DANGER';
    return sev === filterSeverity;
  });

  const criticalCount = notifications.filter((n) =>
    ['CRITICAL', 'DANGER'].includes((n.severity || '').toUpperCase())
  ).length;
  const warningCount = notifications.filter((n) => (n.severity || '').toUpperCase() === 'WARNING').length;

  return (
    <div>
      <PageHeader
        title="Laboratory Operational Alerts"
        subtitle="STAT priority orders, urgent phlebotomy notifications, and abnormal result flags."
        actions={
          <Button variant="secondary" size="sm" onClick={fetchNotifications} disabled={loading}>
            <RefreshIcon size={15} />
            Refresh Feed
          </Button>
        }
      />

      <div className="ms-tabs">
        {[
          { id: 'ALL', label: 'All Alerts', count: notifications.length },
          { id: 'CRITICAL', label: 'STAT & Critical', count: criticalCount },
          { id: 'WARNING', label: 'Warnings', count: warningCount },
          { id: 'INFO', label: 'Informational' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`ms-tab ${filterSeverity === tab.id ? 'active' : ''}`}
            onClick={() => setFilterSeverity(tab.id)}
          >
            {tab.label}
            {tab.count !== undefined && <span className="ms-tab-count">{tab.count}</span>}
          </button>
        ))}
      </div>

      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={5} cols={2} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={fetchNotifications} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<BellIcon size={26} />}
            title="No alerts in this category"
            description="All STAT diagnostic orders and critical alerts are current."
            action={
              filterSeverity !== 'ALL' ? (
                <Button variant="secondary" size="sm" onClick={() => setFilterSeverity('ALL')}>
                  Show All Alerts
                </Button>
              ) : null
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filtered.map((item, idx) => {
              const sev = (item.severity || 'INFO').toUpperCase();
              const isCritical = sev === 'CRITICAL' || sev === 'DANGER';
              const isWarning = sev === 'WARNING';

              return (
                <div
                  key={item.id || idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    flexWrap: 'wrap',
                    padding: '1.15rem 1.35rem',
                    borderBottom: idx < filtered.length - 1 ? '1px solid var(--border-light)' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', gap: '0.9rem', flex: '1 1 260px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: isCritical ? '#FEF2F2' : isWarning ? '#FFFBEB' : '#EFF6FF',
                        color: isCritical ? '#DC2626' : isWarning ? '#D97706' : '#2563EB',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {isCritical || isWarning ? <AlertTriangleIcon size={18} /> : <BellIcon size={18} />}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                        <h3 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          {item.title || 'Laboratory Notification'}
                        </h3>
                        <StatusBadge
                          status={sev}
                          label={isCritical ? 'CRITICAL / STAT' : isWarning ? 'ATTENTION' : 'NOTICE'}
                        />
                      </div>
                      <p style={{ margin: '0 0 0.4rem', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {item.message}
                      </p>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(item.timestamp)}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(isCritical ? '/laboratory/completed-tests' : '/laboratory/test-requests')}
                    >
                      {isCritical ? 'Review Findings' : 'View Requests'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};

export default LabNotificationsPage;
