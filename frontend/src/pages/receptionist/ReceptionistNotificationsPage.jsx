import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { BellIcon, AlertTriangleIcon, ClockIcon, CheckCircleIcon, RefreshIcon } from '../../components/common/Icons';
import { formatDateTime } from '../../utils/formatters';

export const ReceptionistNotificationsPage = () => {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem('reception_read_notifications');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const fetchNotifications = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const data = await receptionistService.getNotifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to retrieve front desk operational alerts.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(false);
  }, [fetchNotifications]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchNotifications(true);
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const toggleReadStatus = (id) => {
    setReadIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('reception_read_notifications', JSON.stringify(next));
      } catch {
        // ignore storage quota failures
      }
      return next;
    });
  };

  const markAllAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    try {
      localStorage.setItem('reception_read_notifications', JSON.stringify(allIds));
    } catch {
      // ignore storage quota failures
    }
  };

  const metrics = useMemo(() => {
    const total = notifications.length;
    const unread = notifications.filter((n) => !readIds.includes(n.id)).length;
    const urgent = notifications.filter((n) => n.severity === 'WARNING' || n.type === 'LONG_WAIT').length;
    const doctorNotices = notifications.filter((n) => n.type === 'DOCTOR_UNAVAILABLE').length;
    return { total, unread, urgent, doctorNotices };
  }, [notifications, readIds]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (filterType === 'URGENT') return item.severity === 'WARNING' || item.type === 'LONG_WAIT';
      if (filterType === 'DOCTOR') return item.type === 'DOCTOR_UNAVAILABLE';
      if (filterType === 'APPOINTMENTS') {
        return item.type === 'NEW_APPOINTMENT' || item.type === 'CANCELLED_APPOINTMENT';
      }
      if (filterType === 'UNREAD') return !readIds.includes(item.id);
      return true;
    });
  }, [notifications, filterType, readIds]);

  const getQuickAction = (item) => {
    if (item.type === 'LONG_WAIT') {
      return (
        <Button variant="secondary" size="sm" onClick={() => navigate('/receptionist/queue')}>
          Open Queue
        </Button>
      );
    }
    if (item.type === 'DOCTOR_UNAVAILABLE') {
      return (
        <Button variant="secondary" size="sm" onClick={() => navigate('/receptionist/doctor-availability')}>
          Doctor Roster
        </Button>
      );
    }
    if (item.type === 'NEW_APPOINTMENT' || item.type === 'CANCELLED_APPOINTMENT') {
      return (
        <Button variant="secondary" size="sm" onClick={() => navigate('/receptionist/appointments')}>
          Appointments
        </Button>
      );
    }
    return null;
  };

  return (
    <div>
      <PageHeader
        title="Operational Alerts & Notifications"
        subtitle="Track long lobby waits, doctor schedule changes, and intake updates (auto-refreshes every 30s)."
        actions={
          <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
            {metrics.unread > 0 && (
              <Button variant="outline" size="sm" onClick={markAllAsRead}>
                Mark All Read
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => fetchNotifications(true)} loading={refreshing}>
              <RefreshIcon size={15} />
              Refresh
            </Button>
          </div>
        }
      />

      <div className="ms-kpi-grid">
        <StatCard
          title="Total Feed Items"
          value={metrics.total}
          subtitle="Operational events"
          icon={<BellIcon size={20} />}
          tone="navy"
        />
        <StatCard
          title="Unread Notices"
          value={metrics.unread}
          subtitle="Pending acknowledgement"
          icon={<CheckCircleIcon size={20} />}
          tone="teal"
        />
        <StatCard
          title="Long-Wait / Urgent"
          value={metrics.urgent}
          subtitle="Immediate desk attention"
          icon={<ClockIcon size={20} />}
          tone="warning"
        />
        <StatCard
          title="Doctor Roster Updates"
          value={metrics.doctorNotices}
          subtitle="Availability changes"
          icon={<AlertTriangleIcon size={20} />}
          tone="danger"
        />
      </div>

      {/* Category Filter Tabs */}
      <div className="ms-tabs">
        {[
          { id: 'ALL', label: 'All Alerts', count: metrics.total },
          { id: 'UNREAD', label: 'Unread', count: metrics.unread },
          { id: 'URGENT', label: 'Urgent / Wait Alerts', count: metrics.urgent },
          { id: 'DOCTOR', label: 'Doctor Schedule', count: metrics.doctorNotices },
          { id: 'APPOINTMENTS', label: 'Appointment Events' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`ms-tab ${filterType === tab.id ? 'active' : ''}`}
            onClick={() => setFilterType(tab.id)}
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
            <ErrorState message={error} onRetry={() => fetchNotifications(false)} />
          </div>
        ) : filteredNotifications.length === 0 ? (
          <EmptyState
            icon={<BellIcon size={26} />}
            title="No notifications in this view"
            description="Your operational feed is clear for the selected filter."
            action={
              filterType !== 'ALL' ? (
                <Button variant="secondary" size="sm" onClick={() => setFilterType('ALL')}>
                  Show All Alerts
                </Button>
              ) : null
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filteredNotifications.map((item, idx) => {
              const isRead = readIds.includes(item.id);
              return (
                <div
                  key={item.id || idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    flexWrap: 'wrap',
                    padding: '1.1rem 1.35rem',
                    backgroundColor: isRead ? '#FFFFFF' : '#F8FAFC',
                    borderBottom: idx < filteredNotifications.length - 1 ? '1px solid var(--border-light)' : 'none',
                  }}
                >
                  <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                      {!isRead && (
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--primary-600)',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <h3 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        {item.title || 'Front Desk Alert'}
                      </h3>
                      {item.severity && <StatusBadge status={item.severity} />}
                    </div>

                    <p style={{ margin: '0 0 0.45rem', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {item.message}
                    </p>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {formatDateTime(item.timestamp)}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {getQuickAction(item)}
                    <Button variant="outline" size="sm" onClick={() => toggleReadStatus(item.id)}>
                      {isRead ? 'Mark Unread' : 'Mark Read'}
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

export default ReceptionistNotificationsPage;
