import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import receptionistService from '../../services/receptionistService';

export const PatientQueuePage = () => {
  const navigate = useNavigate();

  const [queueItems, setQueueItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('ACTIVE'); // 'ACTIVE', 'COMPLETED', 'ALL'
  const [actionInProgressId, setActionInProgressId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchQueue = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await receptionistService.getPatientQueue(activeTab);
      setQueueItems(data);
    } catch (err) {
      console.error('[MediSphere] Failed to load patient queue:', err);
      setError(err.response?.data?.message || err.message || 'Unable to load OPD patient queue.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [activeTab]);

  // Periodic auto-refresh every 30 seconds for live queue tracking
  useEffect(() => {
    const interval = setInterval(() => {
      fetchQueue(true);
    }, 30000);
    return () => clearInterval(interval);
  }, [activeTab]);

  const handleUpdateStatus = async (appointmentId, nextStatus) => {
    setActionInProgressId(appointmentId);
    try {
      await receptionistService.updateAppointmentStatus(appointmentId, nextStatus);
      fetchQueue(true);
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to update queue status.');
    } finally {
      setActionInProgressId(null);
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return '--:--';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'CHECKED_IN':
        return { bg: '#e0f2fe', text: '#0369a1', label: 'Checked In' };
      case 'WAITING':
        return { bg: '#fef3c7', text: '#92400e', label: 'Waiting in Lobby' };
      case 'IN_PROGRESS':
        return { bg: '#ede9fe', text: '#5b21b6', label: 'In Consultation Room' };
      case 'COMPLETED':
        return { bg: '#dcfce7', text: '#166534', label: 'Completed' };
      case 'CANCELLED':
        return { bg: '#fee2e2', text: '#991b1b', label: 'Cancelled' };
      default:
        return { bg: '#f1f5f9', text: '#475569', label: status };
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Page Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        backgroundColor: 'var(--bg-surface)',
        padding: '1.5rem 2rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <Link to="/receptionist/dashboard" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Reception Desk
            </Link>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>/</span>
            <span style={{ color: 'var(--primary-600)', fontSize: '0.85rem', fontWeight: 600 }}>Live OPD Queue</span>
          </div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, margin: 0 }}>Outpatient Department (OPD) Queue</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', fontSize: '0.925rem' }}>
            Real-time patient lobby dispatch, consultation room coordination, wait-time tracking, and walk-in intake.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <Button
            variant="outline"
            onClick={() => fetchQueue(true)}
            disabled={loading || refreshing}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <svg
              width="16"
              height="16"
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
            <span>{refreshing ? 'Updating...' : 'Live Refresh'}</span>
          </Button>

          <Button
            variant="primary"
            onClick={() => navigate('/receptionist/patient-allocation')}
            style={{ padding: '0.625rem 1.25rem', fontWeight: 600 }}
          >
            + Add Walk-In Patient
          </Button>
        </div>
      </div>

      {/* Queue Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem' }}>
        <button
          type="button"
          onClick={() => setActiveTab('ACTIVE')}
          style={{
            padding: '0.625rem 1.25rem',
            borderRadius: 'var(--radius-md) var(--radius-md) 0 0',
            fontWeight: 700,
            fontSize: '0.9rem',
            border: 'none',
            borderBottom: activeTab === 'ACTIVE' ? '3px solid var(--primary-600)' : '3px solid transparent',
            color: activeTab === 'ACTIVE' ? 'var(--primary-700)' : 'var(--text-secondary)',
            backgroundColor: activeTab === 'ACTIVE' ? 'var(--bg-surface)' : 'transparent',
            cursor: 'pointer'
          }}
        >
          Active Lobby Queue ({activeTab === 'ACTIVE' ? queueItems.length : '•'})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('COMPLETED')}
          style={{
            padding: '0.625rem 1.25rem',
            borderRadius: 'var(--radius-md) var(--radius-md) 0 0',
            fontWeight: 700,
            fontSize: '0.9rem',
            border: 'none',
            borderBottom: activeTab === 'COMPLETED' ? '3px solid var(--primary-600)' : '3px solid transparent',
            color: activeTab === 'COMPLETED' ? 'var(--primary-700)' : 'var(--text-secondary)',
            backgroundColor: activeTab === 'COMPLETED' ? 'var(--bg-surface)' : 'transparent',
            cursor: 'pointer'
          }}
        >
          Completed Visits ({activeTab === 'COMPLETED' ? queueItems.length : '•'})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ALL')}
          style={{
            padding: '0.625rem 1.25rem',
            borderRadius: 'var(--radius-md) var(--radius-md) 0 0',
            fontWeight: 700,
            fontSize: '0.9rem',
            border: 'none',
            borderBottom: activeTab === 'ALL' ? '3px solid var(--primary-600)' : '3px solid transparent',
            color: activeTab === 'ALL' ? 'var(--primary-700)' : 'var(--text-secondary)',
            backgroundColor: activeTab === 'ALL' ? 'var(--bg-surface)' : 'transparent',
            cursor: 'pointer'
          }}
        >
          All Today's Queue
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-error">
          <div>{error}</div>
        </div>
      )}

      {/* Queue Table Card */}
      <Card title={`Queue Roster (${queueItems.length} Patients)`}>
        {loading ? (
          <div style={{ padding: '3.5rem', textAlign: 'center' }}>
            <LoadingSpinner />
            <p style={{ marginTop: '0.75rem', color: 'var(--text-secondary)' }}>Synchronizing live patient queue...</p>
          </div>
        ) : queueItems.length === 0 ? (
          <div style={{
            padding: '3rem 1.5rem',
            textAlign: 'center',
            backgroundColor: 'var(--bg-page)',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border-color)'
          }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" style={{ margin: '0 auto 0.75rem' }}>
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <p style={{ fontWeight: 700, color: 'var(--text-secondary)', margin: 0, fontSize: '1.05rem' }}>
              No Patients Currently in this Queue Category
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.25rem 0 1.25rem' }}>
              When scheduled patients arrive or walk-in patients are checked in, they will appear here automatically.
            </p>
            <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-allocation')}>
              + Add Walk-In Patient Now
            </Button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '0.75rem 0.5rem', width: '60px' }}>Token #</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Patient Name & ID</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Assigned Doctor</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Appointment Time</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Waiting Duration</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Queue Status</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Lobby Actions</th>
                </tr>
              </thead>
              <tbody>
                {queueItems.map((item) => {
                  const badge = getStatusBadge(item.queueStatus);
                  const isLongWait = item.waitingDurationMinutes > 30 && ['CHECKED_IN', 'WAITING'].includes(item.queueStatus);
                  const isActing = actionInProgressId === item.appointmentId;

                  return (
                    <tr
                      key={item.appointmentId}
                      style={{
                        borderBottom: '1px solid var(--border-color)',
                        backgroundColor: isLongWait ? '#fffbeb' : 'transparent'
                      }}
                    >
                      {/* Queue Token # */}
                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <div style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '50%',
                          backgroundColor: item.queueStatus === 'IN_PROGRESS' ? '#ede9fe' : 'var(--primary-100)',
                          color: item.queueStatus === 'IN_PROGRESS' ? '#5b21b6' : 'var(--primary-700)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 900,
                          fontSize: '0.95rem'
                        }}>
                          {item.queueNumber}
                        </div>
                      </td>

                      {/* Patient Name */}
                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <div style={{ fontWeight: 800, color: 'var(--text-main)' }}>{item.patientName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {item.patientCode} {item.patientPhone && `• ${item.patientPhone}`}
                        </div>
                      </td>

                      {/* Assigned Doctor */}
                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <div style={{ fontWeight: 700 }}>{item.doctorName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {item.doctorSpecialization}
                        </div>
                      </td>

                      {/* Appointment Time */}
                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <div style={{ fontWeight: 700, color: 'var(--primary-700)' }}>
                          {formatTime(item.appointmentTime)}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Appt #{item.appointmentNumber}
                        </div>
                      </td>

                      {/* Waiting Duration */}
                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        {item.queueStatus === 'COMPLETED' ? (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Finished</span>
                        ) : (
                          <div>
                            <span style={{
                              fontWeight: 700,
                              color: isLongWait ? '#b45309' : 'var(--text-main)',
                              fontSize: '0.85rem'
                            }}>
                              {item.waitingDurationMinutes} mins
                            </span>
                            {isLongWait && (
                              <div style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 700 }}>
                                ⚠️ Long Wait Alert
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Queue Status Badge */}
                      <td style={{ padding: '0.875rem 0.5rem' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: badge.bg,
                          color: badge.text
                        }}>
                          {badge.label}
                        </span>
                      </td>

                      {/* Lobby Dispatch Actions */}
                      <td style={{ padding: '0.875rem 0.5rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                          {item.queueStatus === 'CHECKED_IN' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isActing}
                              onClick={() => handleUpdateStatus(item.appointmentId, 'WAITING')}
                            >
                              Send to Waiting Lobby
                            </Button>
                          )}

                          {item.queueStatus === 'WAITING' && (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isActing}
                              onClick={() => handleUpdateStatus(item.appointmentId, 'IN_PROGRESS')}
                              style={{ backgroundColor: '#6d28d9', borderColor: '#6d28d9' }}
                            >
                              Send into Doctor Room →
                            </Button>
                          )}

                          {item.queueStatus === 'IN_PROGRESS' && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isActing}
                              onClick={() => handleUpdateStatus(item.appointmentId, 'COMPLETED')}
                              style={{ color: '#16a34a', borderColor: '#86efac' }}
                            >
                              Mark Visit Complete ✓
                            </Button>
                          )}

                          {['CHECKED_IN', 'WAITING'].includes(item.queueStatus) && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isActing}
                              onClick={() => handleUpdateStatus(item.appointmentId, 'CANCELLED')}
                              style={{ color: '#dc2626', borderColor: '#fca5a5' }}
                            >
                              No-Show / Cancel
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default PatientQueuePage;
