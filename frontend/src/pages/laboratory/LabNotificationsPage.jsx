import React, { useState, useEffect, useCallback } from 'react';
import laboratoryService from '../../services/laboratoryService';

export const LabNotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterSeverity, setFilterSeverity] = useState('ALL');

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await laboratoryService.getNotifications();
      setNotifications(data || []);
    } catch (err) {
      console.error('Failed to load notifications:', err);
      setError('Unable to load laboratory operational alerts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const filtered = notifications.filter((n) => {
    if (filterSeverity === 'ALL') return true;
    return n.severity === filterSeverity;
  });

  const getSeverityBadge = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DANGER':
      case 'CRITICAL':
        return { bg: '#fee2e2', color: '#dc2626', border: '#fca5a5', label: 'CRITICAL / STAT' };
      case 'WARNING':
        return { bg: '#fffbeb', color: '#d97706', border: '#fde68a', label: 'ATTENTION' };
      default:
        return { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe', label: 'NOTICE' };
    }
  };

  const formatTimestamp = (isoString) => {
    if (!isoString) return 'Just now';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' });
    } catch {
      return isoString;
    }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Title Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          backgroundColor: '#ffffff',
          padding: '1.25rem 1.5rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Laboratory Operational Alerts
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            STAT priority orders, urgent phlebotomy requests, and critical diagnostic value flags.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchNotifications}
          style={{
            padding: '0.45rem 0.95rem',
            backgroundColor: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            fontSize: '0.825rem',
            fontWeight: 600,
            cursor: 'pointer',
            color: '#334155',
          }}
        >
          Refresh Feed
        </button>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>
        {['ALL', 'CRITICAL', 'WARNING', 'INFO'].map((sev) => (
          <button
            key={sev}
            type="button"
            onClick={() => setFilterSeverity(sev)}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: filterSeverity === sev ? '#0d9488' : 'transparent',
              color: filterSeverity === sev ? '#ffffff' : '#64748b',
              fontWeight: 600,
              fontSize: '0.8rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            {sev === 'ALL' ? 'All Alerts' : sev === 'CRITICAL' ? 'STAT & Critical' : sev === 'WARNING' ? 'Warnings' : 'Informational'}
          </button>
        ))}
      </div>

      {/* Error state */}
      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c' }}>
          {error}
        </div>
      )}

      {/* Notifications List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
            Loading diagnostic operational notifications...
          </div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              padding: '3.5rem 1.5rem',
              textAlign: 'center',
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px dashed #cbd5e1',
            }}
          >
            <p style={{ margin: 0, fontWeight: 700, color: '#334155', fontSize: '0.95rem' }}>
              No alerts found
            </p>
            <p style={{ margin: '0.25rem 0 0', color: '#94a3b8', fontSize: '0.825rem' }}>
              All STAT laboratory orders and critical specimens are current.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const badge = getSeverityBadge(item.severity);

            return (
              <div
                key={item.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  boxShadow: '0 1px 2px rgba(0, 0, 0, 0.02)',
                }}
              >
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: badge.bg,
                    color: badge.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '1rem',
                    flexShrink: 0,
                  }}
                >
                  !
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.925rem', color: '#0f172a' }}>
                        {item.title}
                      </span>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '4px',
                          backgroundColor: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                        }}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                      {formatTimestamp(item.timestamp)}
                    </span>
                  </div>

                  <p style={{ margin: '0.4rem 0 0', fontSize: '0.85rem', color: '#475569', lineHeight: 1.5 }}>
                    {item.message}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default LabNotificationsPage;

