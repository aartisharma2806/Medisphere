import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { ClockIcon, PlusIcon, RefreshIcon } from '../../components/common/Icons';
import { formatTime } from '../../utils/formatters';

export const PatientQueuePage = () => {
  const navigate = useNavigate();

  const [queueItems, setQueueItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('ACTIVE');
  const [actionInProgressId, setActionInProgressId] = useState(null);
  const [toast, setToast] = useState(null);
  const [cancelConfirmItem, setCancelConfirmItem] = useState(null);

  const fetchQueue = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const data = await receptionistService.getPatientQueue(activeTab);
      setQueueItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load OPD lobby queue.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchQueue(false);
  }, [fetchQueue]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchQueue(true);
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchQueue]);

  const handleUpdateStatus = async (appointmentId, nextStatus, label) => {
    setActionInProgressId(appointmentId);
    setToast(null);
    try {
      await receptionistService.updateAppointmentStatus(appointmentId, nextStatus);
      setToast({
        type: 'success',
        title: 'Queue Updated',
        message: label || `Patient status transitioned to ${nextStatus.replace(/_/g, ' ').toLowerCase()}.`,
      });
      fetchQueue(true);
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Queue Update Failed',
        message: err.response?.data?.message || err.message || 'Unable to update queue status.',
      });
    } finally {
      setActionInProgressId(null);
      setCancelConfirmItem(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="OPD Patient Lobby Queue"
        subtitle="Monitor live token numbers, waiting times, and consultation room dispatch (auto-refreshes every 30s)."
        actions={
          <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
            <Button variant="secondary" size="sm" onClick={() => fetchQueue(true)} loading={refreshing}>
              <RefreshIcon size={15} />
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-allocation')}>
              <PlusIcon size={15} />
              Add Walk-In
            </Button>
          </div>
        }
      />

      {toast && (
        <div style={{ marginBottom: '1.25rem' }}>
          <ToastBanner
            type={toast.type}
            title={toast.title}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      {/* Queue View Tabs */}
      <div className="ms-tabs">
        {[
          { id: 'ACTIVE', label: 'Active Lobby Queue' },
          { id: 'COMPLETED', label: 'Completed Visits' },
          { id: 'ALL', label: "All Today's Queue" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`ms-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card
        title={`Queue Roster (${queueItems.length} patient${queueItems.length === 1 ? '' : 's'})`}
        noPadding
      >
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={5} cols={6} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={() => fetchQueue(false)} />
          </div>
        ) : queueItems.length === 0 ? (
          <EmptyState
            icon={<ClockIcon size={26} />}
            title="No patients in this queue view"
            description="Checked-in scheduled appointments and dispatched walk-in patients appear here automatically."
            action={
              <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-allocation')}>
                Allocate Walk-In Patient
              </Button>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Token #</th>
                  <th>Patient Name & ID</th>
                  <th>Assigned Doctor</th>
                  <th>Appointment Time</th>
                  <th>Wait Duration</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Lobby Dispatch</th>
                </tr>
              </thead>
              <tbody>
                {queueItems.map((item) => {
                  const isLongWait = item.waitingDurationMinutes > 30 && ['CHECKED_IN', 'WAITING'].includes(item.queueStatus);
                  const isActing = actionInProgressId === item.appointmentId;

                  return (
                    <tr
                      key={item.appointmentId}
                      style={{ backgroundColor: isLongWait ? '#FFFBEB' : undefined }}
                    >
                      <td>
                        <span
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: 'var(--radius-full)',
                            backgroundColor: item.queueStatus === 'IN_PROGRESS' ? '#EDE9FE' : '#F0FDFA',
                            color: item.queueStatus === 'IN_PROGRESS' ? '#5B21B6' : 'var(--primary-800)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '0.88rem',
                          }}
                        >
                          {item.queueNumber}
                        </span>
                      </td>

                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{item.patientName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {item.patientCode}{item.patientPhone ? ` • ${item.patientPhone}` : ''}
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.doctorName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.doctorSpecialization}</div>
                      </td>

                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 700, color: 'var(--primary-800)' }}>{formatTime(item.appointmentTime)}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Appt #{item.appointmentNumber}</div>
                      </td>

                      <td>
                        {item.queueStatus === 'COMPLETED' ? (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Finished</span>
                        ) : (
                          <div>
                            <span
                              style={{
                                fontWeight: 700,
                                fontSize: '0.84rem',
                                color: isLongWait ? '#B45309' : 'var(--text-main)',
                              }}
                            >
                              {item.waitingDurationMinutes ?? 0} mins
                            </span>
                            {isLongWait && (
                              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#B45309' }}>
                                Long wait alert
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td>
                        <StatusBadge status={item.queueStatus} />
                      </td>

                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {item.queueStatus === 'CHECKED_IN' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isActing}
                              onClick={() =>
                                handleUpdateStatus(item.appointmentId, 'WAITING', `${item.patientName} moved to Waiting Lobby.`)
                              }
                            >
                              Send to Lobby
                            </Button>
                          )}

                          {item.queueStatus === 'WAITING' && (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={isActing}
                              onClick={() =>
                                handleUpdateStatus(item.appointmentId, 'IN_PROGRESS', `${item.patientName} called into Doctor Room.`)
                              }
                            >
                              Call to Room
                            </Button>
                          )}

                          {item.queueStatus === 'IN_PROGRESS' && (
                            <Button
                              variant="success"
                              size="sm"
                              disabled={isActing}
                              onClick={() =>
                                handleUpdateStatus(item.appointmentId, 'COMPLETED', `${item.patientName} consultation completed.`)
                              }
                            >
                              Mark Complete
                            </Button>
                          )}

                          {['CHECKED_IN', 'WAITING'].includes(item.queueStatus) && (
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={isActing}
                              onClick={() => setCancelConfirmItem(item)}
                            >
                              No-Show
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

      <ConfirmDialog
        isOpen={Boolean(cancelConfirmItem)}
        onClose={() => !actionInProgressId && setCancelConfirmItem(null)}
        onConfirm={() =>
          handleUpdateStatus(
            cancelConfirmItem.appointmentId,
            'CANCELLED',
            `Token #${cancelConfirmItem.queueNumber} (${cancelConfirmItem.patientName}) marked as No-Show / Cancelled.`
          )
        }
        title="Mark Patient No-Show / Cancel?"
        message={`This removes ${cancelConfirmItem?.patientName || 'this patient'} (Token #${cancelConfirmItem?.queueNumber || ''}) from the active lobby queue.`}
        confirmText="Cancel Visit"
        variant="danger"
        loading={Boolean(actionInProgressId)}
      />
    </div>
  );
};

export default PatientQueuePage;
