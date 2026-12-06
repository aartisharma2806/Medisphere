import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import patientService from '../../services/patientService';
import { formatDateTime } from '../../utils/formatters';
import { ROUTES } from '../../utils/constants';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { BellIcon, RefreshIcon } from '../../components/common/Icons';

export const PatientNotificationsPage = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterType, setFilterType] = useState('ALL');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await patientService.getDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load portal notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const items = [];
  if (dashboard?.isProfileComplete === false) {
    items.push({
      id: 'profile-incomplete',
      type: 'ACCOUNT',
      title: 'Complete Your Patient Health Profile',
      description: 'Add emergency contact & address details so doctors and reception can complete intake seamlessly.',
      status: 'PENDING',
      link: ROUTES.PATIENT_COMPLETE_PROFILE,
      linkLabel: 'Complete Profile →',
    });
  }

  (dashboard?.recentActivities || []).forEach((act, idx) => {
    const type = String(act.type || 'APPOINTMENT').toUpperCase();
    let link = '/patient/appointments';
    let linkLabel = 'View Appointments';
    if (type === 'PRESCRIPTION') {
      link = '/patient/prescriptions';
      linkLabel = 'View Prescriptions';
    } else if (type === 'LAB_REPORT') {
      link = '/patient/lab-reports';
      linkLabel = 'View Lab Updates';
    }
    items.push({
      id: act.id || act.referenceId || `act-${idx}`,
      type,
      title: act.title || 'Healthcare Activity',
      description: act.description || '',
      timestamp: act.timestamp,
      status: act.status || 'INFO',
      link,
      linkLabel,
    });
  });

  const filteredItems = items.filter((item) => filterType === 'ALL' || item.type === filterType);

  return (
    <div>
      <PageHeader
        eyebrow="Portal Alerts"
        title="Notifications & Health Activity"
        subtitle="Stay up to date with appointment updates, newly issued prescriptions, and account reminders."
        actions={
          <Button variant="outline" size="sm" onClick={loadNotifications}>
            <RefreshIcon size={15} />
            Refresh Alerts
          </Button>
        }
      />

      <div className="filter-bar">
        <div className="ms-tabs" role="tablist">
          {[
            { key: 'ALL', label: `All (${items.length})` },
            { key: 'APPOINTMENT', label: 'Appointments' },
            { key: 'PRESCRIPTION', label: 'Prescriptions' },
            { key: 'LAB_REPORT', label: 'Diagnostics' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={filterType === tab.key}
              onClick={() => setFilterType(tab.key)}
              className={`ms-tab ${filterType === tab.key ? 'is-active' : ''}`.trim()}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Checking health portal alerts..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadNotifications} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<BellIcon size={22} />}
          title="No notifications in this category"
          description="You are all caught up. Updates appear automatically when visits are booked or prescriptions are issued."
          action={
            <Link to="/patient/dashboard" className="btn btn-primary btn-sm">
              Return to Overview
            </Link>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {filteredItems.map((item) => (
            <Card key={item.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.85rem' }}>
                <div style={{ flex: '1 1 280px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                    <StatusBadge status={item.status} />
                    {item.timestamp && (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(item.timestamp)}
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: '1rem', margin: '0 0 0.25rem' }}>{item.title}</h3>
                  <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {item.description}
                  </p>
                </div>

                {item.link && (
                  <Link to={item.link} className="btn btn-outline btn-sm">
                    {item.linkLabel}
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default PatientNotificationsPage;
