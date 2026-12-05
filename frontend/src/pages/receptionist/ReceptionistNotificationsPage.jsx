import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import receptionistService from '../../services/receptionistService';

export const ReceptionistNotificationsPage = () => {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterType, setFilterType] = useState('ALL'); // ALL, URGENT, DOCTOR, APPOINTMENTS
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem('reception_read_notifications');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await receptionistService.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error('[MediSphere] Failed to load reception notifications:', err);
      setError(err.response?.data?.message || err.message || 'Unable to retrieve operational alerts.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Periodic polling every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchNotifications(true);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const toggleReadStatus = (id) => {
    setReadIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('reception_read_notifications', JSON.stringify(next));
      } catch (e) {
        console.error(e);
      }
      return next;
    });
  };

  const markAllAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    try {
      localStorage.setItem('reception_read_notifications', JSON.stringify(allIds));
    } catch (e) {
      console.error(e);
    }
  };

  // KPI Calculations
  const metrics = useMemo(() => {
    const total = notifications.length;
    const unread = notifications.filter((n) => !readIds.includes(n.id)).length;
    const urgent = notifications.filter(
      (n) => n.severity === 'WARNING' || n.type === 'LONG_WAIT'
    ).length;
    const doctorNotices = notifications.filter((n) => n.type === 'DOCTOR_UNAVAILABLE').length;

    return { total, unread, urgent, doctorNotices };
  }, [notifications, readIds]);

  // Filtered Notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (filterType === 'URGENT') {
        return item.severity === 'WARNING' || item.type === 'LONG_WAIT';
      }
      if (filterType === 'DOCTOR') {
        return item.type === 'DOCTOR_UNAVAILABLE';
      }
      if (filterType === 'APPOINTMENTS') {
        return item.type === 'NEW_APPOINTMENT' || item.type === 'CANCELLED_APPOINTMENT';
      }
      if (filterType === 'UNREAD') {
        return !readIds.includes(item.id);
      }
      return true;
    });
  }, [notifications, filterType, readIds]);

  const getSeverityBadge = (severity, type) => {
    if (severity === 'WARNING' || type === 'LONG_WAIT') {
      return {
        bg: '#fef3c7',
        border: '#fde68a',
        text: '#92400e',
        label: 'Urgent Action',
        icon: '⚠️',
      };
    }
    if (severity === 'DANGER' || type === 'CANCELLED_APPOINTMENT') {
      return {
        bg: '#fee2e2',
        border: '#fecaca',
        text: '#991b1b',
        label: 'Cancelled',
        icon: '✕',
      };
    }
    if (severity === 'SUCCESS' || type === 'NEW_APPOINTMENT') {
      return {
        bg: '#dcfce7',
        border: '#bbf7d0',
        text: '#166534',
        label: 'Scheduled',
        icon: '✓',
      };
    }
    return {
      bg: '#e0f2fe',
      border: '#bae6fd',
      text: '#0369a1',
      label: 'Staff Notice',
      icon: 'ℹ️',
    };
  };

  const formatTimestamp = (isoString) => {
    if (!isoString) return 'Just now';
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);

      if (diffMins < 1) return 'Just now';
      if (diffMins === 1) return '1 minute ago';
      if (diffMins < 60) return `${diffMins} minutes ago`;

      const diffHours = Math.floor(diffMins / 60);
      if (diffHours === 1) return '1 hour ago';
      if (diffHours < 24) return `${diffHours} hours ago`;

      return date.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' +
        date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  const getQuickAction = (item) => {
    if (item.type === 'LONG_WAIT') {
      return (
        <Button
          variant="outline"
          size="small"
          onClick={() => navigate('/receptionist/queue')}
          style={{ fontSize: '12px', padding: '6px 12px' }}
        >
          View in Queue →
        </Button>
      );
    }
    if (item.type === 'DOCTOR_UNAVAILABLE') {
      return (
        <Button
          variant="outline"
          size="small"
          onClick={() => navigate('/receptionist/doctor-availability')}
          style={{ fontSize: '12px', padding: '6px 12px' }}
        >
          Roster Schedule →
        </Button>
      );
    }
    if (item.type === 'NEW_APPOINTMENT' || item.type === 'CANCELLED_APPOINTMENT') {
      return (
        <Button
          variant="outline"
          size="small"
          onClick={() => navigate('/receptionist/appointments')}
          style={{ fontSize: '12px', padding: '6px 12px' }}
        >
          Manage Appts →
        </Button>
      );
    }
    return null;
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                background: '#fef3c7',
                color: '#b45309',
                padding: '3px 8px',
                borderRadius: '6px',
              }}
            >
              Real-time Alert Feed
            </span>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Front Desk Alert Center</span>
          </div>
          <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
            Operational Notifications
          </h1>
          <p style={{ color: '#64748b', fontSize: '14px', margin: '4px 0 0' }}>
            Live triage alerts, prolonged patient wait warnings, doctor schedule updates, and appointment shifts.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {metrics.unread > 0 && (
            <Button
              variant="outline"
              size="small"
              onClick={markAllAsRead}
              style={{ height: '38px', fontSize: '13px' }}
            >
              Mark all read
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => fetchNotifications(true)}
            disabled={refreshing || loading}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', height: '38px', fontSize: '13px' }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }}
            >
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            {refreshing ? 'Refreshing...' : 'Refresh Alerts'}
          </Button>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <Card style={{ padding: '18px 20px', borderLeft: '4px solid #3b82f6' }}>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Active Alerts</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#0f172a', marginTop: '6px' }}>
            {metrics.total}
          </div>
          <div style={{ fontSize: '12px', color: '#3b82f6', marginTop: '4px' }}>
            {metrics.unread} unread by front desk
          </div>
        </Card>

        <Card style={{ padding: '18px 20px', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Prolonged Waits (&gt;20m)</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#d97706', marginTop: '6px' }}>
            {metrics.urgent}
          </div>
          <div style={{ fontSize: '12px', color: '#b45309', marginTop: '4px' }}>
            Patients requiring consultation room entry
          </div>
        </Card>

        <Card style={{ padding: '18px 20px', borderLeft: '4px solid #0284c7' }}>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Doctor Shift Notices</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#0284c7', marginTop: '6px' }}>
            {metrics.doctorNotices}
          </div>
          <div style={{ fontSize: '12px', color: '#0369a1', marginTop: '4px' }}>
            Physicians marked off-duty or on leave
          </div>
        </Card>

        <Card style={{ padding: '18px 20px', borderLeft: '4px solid #10b981' }}>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Lobby Sync Status</div>
          <div style={{ fontSize: '15px', fontWeight: '700', color: '#10b981', marginTop: '10px' }}>
            Active (Auto-Sync 30s)
          </div>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
            Live websocket & polling connected
          </div>
        </Card>
      </div>

      {/* Filter Tabs */}
      <Card style={{ padding: '12px 18px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: `All Alerts (${metrics.total})` },
            { id: 'UNREAD', label: `Unread (${metrics.unread})` },
            { id: 'URGENT', label: `Prolonged Waits (${metrics.urgent})` },
            { id: 'DOCTOR', label: `Doctor Roster (${metrics.doctorNotices})` },
            { id: 'APPOINTMENTS', label: 'Appointments' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              style={{
                border: 'none',
                background: filterType === tab.id ? '#0f172a' : '#f1f5f9',
                color: filterType === tab.id ? '#ffffff' : '#475569',
                fontWeight: filterType === tab.id ? '700' : '500',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '13px',
                transition: 'all 0.15s ease',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Error state */}
      {error && (
        <Card
          style={{
            padding: '16px 20px',
            marginBottom: '20px',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '18px' }}>⚠️</span>
            <span style={{ fontSize: '14px', fontWeight: '500' }}>{error}</span>
          </div>
          <Button variant="outline" size="small" onClick={() => fetchNotifications()}>
            Retry
          </Button>
        </Card>
      )}

      {/* Notifications List */}
      {loading ? (
        <Card style={{ padding: '60px 20px', textAlign: 'center' }}>
          <LoadingSpinner size="large" />
          <p style={{ marginTop: '16px', color: '#64748b', fontSize: '14px' }}>
            Fetching front-desk operational alerts...
          </p>
        </Card>
      ) : filteredNotifications.length === 0 ? (
        <Card style={{ padding: '60px 20px', textAlign: 'center' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              background: '#f1f5f9',
              borderRadius: '50%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
              color: '#94a3b8',
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </div>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: '0 0 6px' }}>
            All clear at the Reception Desk
          </h3>
          <p style={{ color: '#64748b', fontSize: '13px', margin: 0 }}>
            {filterType === 'ALL'
              ? 'No active patient bottlenecks or urgent alerts right now.'
              : 'No alerts match the selected category.'}
          </p>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredNotifications.map((item) => {
            const isRead = readIds.includes(item.id);
            const badge = getSeverityBadge(item.severity, item.type);

            return (
              <Card
                key={item.id}
                style={{
                  padding: '18px 20px',
                  borderLeft: `4px solid ${
                    item.severity === 'WARNING' || item.type === 'LONG_WAIT'
                      ? '#f59e0b'
                      : item.severity === 'DANGER'
                      ? '#ef4444'
                      : item.severity === 'SUCCESS'
                      ? '#10b981'
                      : '#3b82f6'
                  }`,
                  backgroundColor: isRead ? '#fafafa' : '#ffffff',
                  opacity: isRead ? 0.85 : 1,
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '16px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', gap: '14px', flex: '1', minWidth: '280px' }}>
                    {/* Severity Icon Indicator */}
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: badge.bg,
                        border: `1px solid ${badge.border}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '16px',
                        flexShrink: 0,
                      }}
                    >
                      {badge.icon}
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h4
                          style={{
                            margin: 0,
                            fontSize: '15px',
                            fontWeight: '700',
                            color: isRead ? '#475569' : '#0f172a',
                          }}
                        >
                          {item.title}
                        </h4>

                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '700',
                            background: badge.bg,
                            color: badge.text,
                            padding: '2px 8px',
                            borderRadius: '12px',
                          }}
                        >
                          {badge.label}
                        </span>

                        {!isRead && (
                          <span
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '50%',
                              background: '#2563eb',
                            }}
                          />
                        )}
                      </div>

                      <p
                        style={{
                          margin: '6px 0 0',
                          fontSize: '13px',
                          color: '#475569',
                          lineHeight: '1.5',
                        }}
                      >
                        {item.message}
                      </p>

                      <div style={{ marginTop: '8px', fontSize: '11px', color: '#94a3b8' }}>
                        {formatTimestamp(item.timestamp)}
                      </div>
                    </div>
                  </div>

                  {/* Actions Column */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexShrink: 0,
                    }}
                  >
                    {getQuickAction(item)}

                    <button
                      onClick={() => toggleReadStatus(item.id)}
                      title={isRead ? 'Mark as Unread' : 'Mark as Read'}
                      style={{
                        background: 'transparent',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        padding: '6px 10px',
                        fontSize: '11px',
                        fontWeight: '600',
                        color: '#64748b',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {isRead ? 'Mark Unread' : 'Dismiss'}
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ReceptionistNotificationsPage;
