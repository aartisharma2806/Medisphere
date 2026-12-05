import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { staffService } from '../../services/staffService';
import { USER_ROLES } from '../../utils/constants';

export const AdminDashboard = () => {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await staffService.getDashboardStatistics();
      if (res && res.data) {
        setStats(res.data);
      }
    } catch (err) {
      console.error('[MediSphere] Failed to fetch admin dashboard stats:', err);
      setError(err.response?.data?.message || 'Could not load administrative statistics from the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const adminName = profile
    ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || profile.email
    : user?.user_metadata?.first_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
      : 'Administrator';

  const getRoleBadge = (role) => {
    switch (role) {
      case 'DOCTOR':
        return <span className="badge badge-doctor">Doctor</span>;
      case 'RECEPTIONIST':
        return <span className="badge badge-receptionist">Receptionist</span>;
      case 'LABORATORY_STAFF':
      case 'LAB_STAFF':
        return <span className="badge badge-laboratory">Lab Staff</span>;
      case 'ADMIN':
        return <span className="badge badge-admin">Admin</span>;
      default:
        return <span className="badge">{role}</span>;
    }
  };

  const formatActivityTime = (isoString) => {
    if (!isoString) return 'Just now';
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '2rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.25rem' }}>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 800, margin: 0 }}>Hospital Administration Portal</h1>
            <span className="badge badge-admin">Verified Admin</span>
          </div>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Welcome back, <strong>{adminName}</strong>. Real-time hospital operations, clinical staffing, and patient metrics.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Button
            variant="outline"
            onClick={fetchDashboardData}
            disabled={loading}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            Refresh
          </Button>
          <Link
            to="/admin/staff?tab=add"
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Staff Member
          </Link>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div style={{ flex: 1 }}>{error}</div>
          <Button variant="outline" onClick={fetchDashboardData} style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
            Retry
          </Button>
        </div>
      )}

      {loading && !stats ? (
        <LoadingSpinner message="Querying live hospital database metrics..." />
      ) : (
        <>
          {/* Primary KPI Grid Required by Prompt */}
          <div className="dashboard-grid" style={{ marginBottom: '2rem' }}>
            {/* Total Doctors */}
            <Card className="stat-card" style={{ borderLeft: '4px solid var(--primary-600)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className="stat-label">Total Doctors</span>
                  <span className="stat-value">{stats?.totalDoctors ?? 0}</span>
                </div>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  backgroundColor: '#e0e7ff',
                  color: '#3730a3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                  </svg>
                </div>
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--primary-700)', fontWeight: 600 }}>
                Licensed physicians & clinicians
              </span>
            </Card>

            {/* Total Receptionists */}
            <Card className="stat-card" style={{ borderLeft: '4px solid #8b5cf6' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className="stat-label">Total Receptionists</span>
                  <span className="stat-value">{stats?.totalReceptionists ?? 0}</span>
                </div>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  backgroundColor: '#f3e8ff',
                  color: '#6b21a8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                  </svg>
                </div>
              </div>
              <span style={{ fontSize: '0.8rem', color: '#6b21a8', fontWeight: 600 }}>
                Front desk & intake operations
              </span>
            </Card>

            {/* Total Laboratory Staff */}
            <Card className="stat-card" style={{ borderLeft: '4px solid #d97706' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className="stat-label">Total Laboratory Staff</span>
                  <span className="stat-value">{stats?.totalLaboratoryStaff ?? 0}</span>
                </div>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  backgroundColor: '#fef3c7',
                  color: '#92400e',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M10 2v7.31L4.36 19.46A2 2 0 0 0 6.09 22h11.82a2 2 0 0 0 1.73-2.54L14 9.31V2" />
                    <line x1="8.5" y1="2" x2="15.5" y2="2" />
                    <line x1="7" y1="16" x2="17" y2="16" />
                  </svg>
                </div>
              </div>
              <span style={{ fontSize: '0.8rem', color: '#92400e', fontWeight: 600 }}>
                Pathology & diagnostic staff
              </span>
            </Card>

            {/* Total Patients */}
            <Card className="stat-card" style={{ borderLeft: '4px solid #059669' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className="stat-label">Total Patients</span>
                  <span className="stat-value">{stats?.totalPatients ?? 0}</span>
                </div>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  backgroundColor: '#d1fae5',
                  color: '#065f46',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
              </div>
              <span style={{ fontSize: '0.8rem', color: '#047857', fontWeight: 600 }}>
                Registered hospital patients
              </span>
            </Card>

            {/* Active Staff */}
            <Card className="stat-card" style={{ borderLeft: '4px solid #10b981' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className="stat-label">Active Staff</span>
                  <span className="stat-value">{stats?.activeStaff ?? 0}</span>
                </div>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  backgroundColor: '#ecfdf5',
                  color: '#047857',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                </div>
              </div>
              <span style={{ fontSize: '0.8rem', color: '#047857', fontWeight: 600 }}>
                Granted active system access
              </span>
            </Card>

            {/* Inactive Staff */}
            <Card className="stat-card" style={{ borderLeft: '4px solid #ef4444' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className="stat-label">Inactive Staff</span>
                  <span className="stat-value">{stats?.inactiveStaff ?? 0}</span>
                </div>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  backgroundColor: '#fef2f2',
                  color: '#b91c1c',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                  </svg>
                </div>
              </div>
              <span style={{ fontSize: '0.8rem', color: '#b91c1c', fontWeight: 600 }}>
                Deactivated / access revoked
              </span>
            </Card>
          </div>

          {/* Quick Navigation Panels */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginBottom: '2.5rem' }}>
            <Link
              to="/admin/staff"
              className="card"
              style={{
                textDecoration: 'none',
                color: 'inherit',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '1.25rem',
                border: '1px solid var(--border-color)',
                transition: 'var(--transition)'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--primary-400)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
            >
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                backgroundColor: 'var(--primary-50)',
                color: 'var(--primary-700)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Manage Staff Registry</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.825rem', margin: '0.2rem 0 0' }}>
                  Filter, search, edit details, or toggle activation status.
                </p>
              </div>
            </Link>

            <Link
              to="/admin/staff?tab=add"
              className="card"
              style={{
                textDecoration: 'none',
                color: 'inherit',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '1.25rem',
                border: '1px solid var(--border-color)',
                transition: 'var(--transition)'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--primary-400)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
            >
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                backgroundColor: '#ecfdf5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="8.5" cy="7" r="4" />
                  <line x1="20" y1="8" x2="20" y2="14" />
                  <line x1="23" y1="11" x2="17" y2="11" />
                </svg>
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Add Staff Member</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.825rem', margin: '0.2rem 0 0' }}>
                  Securely provision account and send invitation email.
                </p>
              </div>
            </Link>

            <Link
              to="/admin/staff?tab=invitations"
              className="card"
              style={{
                textDecoration: 'none',
                color: 'inherit',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '1.25rem',
                border: '1px solid var(--border-color)',
                transition: 'var(--transition)'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--primary-400)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
            >
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                backgroundColor: '#fffbeb',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Staff Invitations</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.825rem', margin: '0.2rem 0 0' }}>
                  {stats?.pendingInvitations ?? 0} pending account onboarding invitations.
                </p>
              </div>
            </Link>
          </div>

          {/* Recent Staff Activity Required by Prompt */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Recent Staff Activity</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.2rem 0 0' }}>
                  Audited onboarding events and staff account updates from PostgreSQL.
                </p>
              </div>
              <Link to="/admin/staff" style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-600)' }}>
                View All Staff →
              </Link>
            </div>

            {(!stats?.recentStaffActivity || stats.recentStaffActivity.length === 0) ? (
              <Card style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                  No recent staff activity records found in the database.
                </p>
              </Card>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Staff Member</th>
                      <th>Staff ID</th>
                      <th>Assigned Role</th>
                      <th>Department</th>
                      <th>Event / Action</th>
                      <th>Status</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentStaffActivity.map((activity, idx) => (
                      <tr key={activity.staffId || idx}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '50%',
                              backgroundColor: '#e2e8f0',
                              color: '#334155',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}>
                              {activity.fullName ? activity.fullName[0].toUpperCase() : 'S'}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem' }}>
                                {activity.fullName || 'Staff Member'}
                              </div>
                              <div style={{ fontSize: '0.775rem', color: 'var(--text-secondary)' }}>
                                {activity.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <code style={{ fontSize: '0.825rem', fontWeight: 600, backgroundColor: 'var(--bg-subtle)', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>
                            {activity.staffId}
                          </code>
                          {activity.staffLoginId && (
                            <div style={{ fontSize: '0.725rem', color: 'var(--primary-600)', fontFamily: 'monospace', marginTop: '0.15rem' }}>
                              {activity.staffLoginId}
                            </div>
                          )}
                        </td>
                        <td>{getRoleBadge(activity.role)}</td>
                        <td style={{ fontSize: '0.85rem' }}>{activity.department}</td>
                        <td>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            color: activity.action === 'Account Deactivated' ? '#b91c1c' : '#047857'
                          }}>
                            {activity.action}
                          </span>
                        </td>
                        <td>
                          <span className={`status-pill ${activity.isActive ? 'status-pill-active' : 'status-pill-inactive'}`}>
                            {activity.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {formatActivityTime(activity.timestamp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
