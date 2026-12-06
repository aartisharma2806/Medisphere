import React, { useState, useEffect, useCallback } from 'react';
import { doctorService } from '../../services/doctorService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { BellIcon, RefreshIcon, AlertTriangleIcon, CheckCircleIcon } from '../../components/common/Icons';
import { formatDateTime } from '../../utils/formatters';

const DoctorNotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await doctorService.getNotifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load clinical notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const urgentCount = notifications.filter((n) =>
    ['URGENT', 'CRITICAL', 'DANGER', 'WARNING'].includes((n.severity || '').toUpperCase())
  ).length;

  const filtered = notifications.filter((n) => {
    const sev = (n.severity || '').toUpperCase();
    if (filter === 'URGENT') {
      return ['URGENT', 'CRITICAL', 'DANGER', 'WARNING'].includes(sev);
    }
    if (filter === 'UPDATES') {
      return !['URGENT', 'CRITICAL', 'DANGER', 'WARNING'].includes(sev);
    }
    return true;
  });

  const getSeverityBadgeStyle = (severity) => {
    const sev = (severity || '').toUpperCase();
    if (['URGENT', 'CRITICAL', 'DANGER'].includes(sev)) {
      return { bg: '#FEF2F2', border: '#FECACA', iconColor: '#DC2626', icon: <AlertTriangleIcon size={18} /> };
    }
    if (sev === 'WARNING') {
      return { bg: '#FFFBEB', border: '#FDE68A', iconColor: '#D97706', icon: <AlertTriangleIcon size={18} /> };
    }
    if (sev === 'SUCCESS' || sev === 'COMPLETED') {
      return { bg: '#ECFDF5', border: '#A7F3D0', iconColor: '#059669', icon: <CheckCircleIcon size={18} /> };
    }
    return { bg: '#F0FDFA', border: '#CCFBF1', iconColor: '#0D9488', icon: <BellIcon size={18} /> };
  };

  return (
    <div>
      <PageHeader
        title="Clinical Notifications"
        subtitle="Stay updated on urgent patient intake alerts, laboratory completions, and schedule updates."
        actions={
          <Button variant="secondary" size="sm" onClick={fetchNotifications} disabled={loading}>
            <RefreshIcon size={15} />
            Refresh
          </Button>
        }
      />

      {/* Filter Tabs */}
      <div className="ms-tabs">
        <button
          type="button"
          className={`ms-tab ${filter === 'ALL' ? 'active' : ''}`}
          onClick={() => setFilter('ALL')}
        >
          All Alerts
          <span className="ms-tab-count">{notifications.length}</span>
        </button>
        <button
          type="button"
          className={`ms-tab ${filter === 'URGENT' ? 'active' : ''}`}
          onClick={() => setFilter('URGENT')}
        >
          Urgent & Warnings
          <span className="ms-tab-count">{urgentCount}</span>
        </button>
        <button
          type="button"
          className={`ms-tab ${filter === 'UPDATES' ? 'active' : ''}`}
          onClick={() => setFilter('UPDATES')}
        >
          General Updates
          <span className="ms-tab-count">{notifications.length - urgentCount}</span>
        </button>
      </div>

      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={4} cols={2} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={fetchNotifications} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<BellIcon size={26} />}
            title="All caught up"
            description={
              filter === 'ALL'
                ? 'You have no clinical alerts or system notifications at this time.'
                : 'No notifications match the selected category.'
            }
            action={
              filter !== 'ALL' ? (
                <Button variant="secondary" size="sm" onClick={() => setFilter('ALL')}>
                  Show All Alerts
                </Button>
              ) : null
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filtered.map((item, idx) => {
              const style = getSeverityBadgeStyle(item.severity);
              return (
                <div
                  key={item.id || idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    padding: '1.15rem 1.35rem',
                    borderBottom: idx < filtered.length - 1 ? '1px solid var(--border-light)' : 'none',
                  }}
                >
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: style.bg,
                      border: `1px solid ${style.border}`,
                      color: style.iconColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '0.1rem',
                    }}
                  >
                    {style.icon}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        flexWrap: 'wrap',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          {item.title || 'Clinical Notice'}
                        </h3>
                        {item.severity && <StatusBadge status={item.severity} />}
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {formatDateTime(item.timestamp)}
                      </span>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                      {item.message}
                    </p>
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

export default DoctorNotificationsPage;
