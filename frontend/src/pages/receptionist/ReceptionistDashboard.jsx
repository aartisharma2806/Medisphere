import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { HorizontalBreakdownChart } from '../../components/common/DataChart';
import {
  UsersIcon,
  CalendarIcon,
  ClockIcon,
  ActivityIcon,
  RefreshIcon,
  PlusIcon,
  UserPlusIcon,
  CreditCardIcon,
} from '../../components/common/Icons';
import { toLocalDateString, formatDate, formatTime } from '../../utils/formatters';

export const ReceptionistDashboard = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [liveQueue, setLiveQueue] = useState([]);
  const [recentPatients, setRecentPatients] = useState([]);
  const [doctorAvailabilityList, setDoctorAvailabilityList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [selectedDate, setSelectedDate] = useState(() => toLocalDateString());
  const [selectedDoctorFilter, setSelectedDoctorFilter] = useState('ALL');
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  const displayName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ''}`.trim()
    : user?.user_metadata?.first_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
      : 'Reception Desk';

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const fetchDashboardData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [dashboardData, queueData, patientsData, availData] = await Promise.all([
        receptionistService.getDashboard(),
        receptionistService.getPatientQueue('ACTIVE').catch(() => []),
        receptionistService.searchPatients('').catch(() => []),
        receptionistService.getDoctorAvailability(selectedDate).catch(() => []),
      ]);
      setStats(dashboardData || {});
      setLiveQueue(Array.isArray(queueData) ? queueData : []);
      setRecentPatients(Array.isArray(patientsData) ? patientsData.slice(0, 5) : []);
      setDoctorAvailabilityList(Array.isArray(availData) ? availData : []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to sync operational metrics with server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchDashboardData(false);
  }, []);

  useEffect(() => {
    let active = true;
    const loadRoster = async () => {
      setLoadingSchedule(true);
      try {
        const data = await receptionistService.getDoctorAvailability(selectedDate);
        if (active) setDoctorAvailabilityList(Array.isArray(data) ? data : []);
      } catch {
        // non-blocking roster refresh error handled gracefully
      } finally {
        if (active) setLoadingSchedule(false);
      }
    };
    loadRoster();
    return () => { active = false; };
  }, [selectedDate]);

  const handleQuickCallIn = async (item) => {
    setToast(null);
    try {
      await receptionistService.updateAppointmentStatus(item.appointmentId, 'IN_PROGRESS');
      setToast({
        type: 'success',
        title: 'Patient Called In',
        message: `${item.patientName} (Token #${item.queueNumber}) moved to consultation room.`,
      });
      fetchDashboardData(true);
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Queue Update Failed',
        message: err.response?.data?.message || err.message || 'Unable to update queue status.',
      });
    }
  };

  const queueChartItems = useMemo(() => {
    const counts = { CHECKED_IN: 0, WAITING: 0, IN_PROGRESS: 0 };
    liveQueue.forEach((q) => {
      const st = (q.queueStatus || '').toUpperCase();
      if (st in counts) counts[st] += 1;
    });
    return [
      { label: 'Checked In', count: counts.CHECKED_IN, color: '#0284C7' },
      { label: 'Waiting in Lobby', count: counts.WAITING, color: '#D97706' },
      { label: 'In Consultation', count: counts.IN_PROGRESS, color: '#0D9488' },
    ];
  }, [liveQueue]);

  const filteredDoctors = useMemo(() => {
    if (selectedDoctorFilter === 'ALL') return doctorAvailabilityList;
    return doctorAvailabilityList.filter((d) => String(d.doctorId) === String(selectedDoctorFilter));
  }, [doctorAvailabilityList, selectedDoctorFilter]);

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  if (loading) {
    return (
      <div>
        <PageHeader
          title={`${getGreeting()}, ${displayName}`}
          subtitle={`Hospital operations overview for ${todayFormatted}`}
        />
        <DashboardSkeleton cards={4} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`${getGreeting()}, ${displayName}`}
        subtitle={`Hospital operations overview for ${todayFormatted}`}
        actions={
          <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
            <Button variant="secondary" size="sm" onClick={() => fetchDashboardData(true)} loading={refreshing}>
              <RefreshIcon size={15} />
              Sync Live
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-allocation')}>
              <PlusIcon size={15} />
              Allocate Patient
            </Button>
          </div>
        }
      />

      {error && (
        <div style={{ marginBottom: '1.25rem' }}>
          <ErrorState message={error} onRetry={() => fetchDashboardData(true)} />
        </div>
      )}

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

      {/* KPI Metrics Row */}
      <div className="ms-kpi-grid">
        <StatCard
          title="Registered Patients"
          value={stats?.totalRegisteredPatients ?? 0}
          subtitle="Active Electronic Health Records"
          icon={<UsersIcon size={20} />}
          tone="navy"
        />
        <StatCard
          title="Today's Appointments"
          value={stats?.todayAppointments ?? 0}
          subtitle="Scheduled OPD consultations"
          icon={<CalendarIcon size={20} />}
          tone="teal"
        />
        <StatCard
          title="Lobby Queue"
          value={stats?.waitingPatients ?? liveQueue.length}
          subtitle={liveQueue.length > 0 ? 'Patients currently active in desk queue' : 'Lobby queue is clear'}
          icon={<ClockIcon size={20} />}
          tone="warning"
        />
        <StatCard
          title="Available Doctors"
          value={stats?.availableDoctors ?? 0}
          subtitle="On-duty clinicians ready for slots"
          icon={<ActivityIcon size={20} />}
          tone="success"
        />
      </div>

      {/* Primary Workspace Split: Live OPD Queue & Lobby Distribution */}
      <div className="ms-grid-asymmetric" style={{ marginBottom: '1.5rem' }}>
        <Card
          title="Live OPD Lobby Queue"
          subtitle={`${liveQueue.length} active patient${liveQueue.length === 1 ? '' : 's'} checked in or awaiting room`}
          headerAction={
            <Link to="/receptionist/queue" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-700)' }}>
              Full Queue Desk
            </Link>
          }
          noPadding
        >
          {liveQueue.length === 0 ? (
            <EmptyState
              icon={<ClockIcon size={24} />}
              title="No active patients in queue"
              description="Checked-in walk-ins and arriving scheduled patients appear here automatically."
              action={
                <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-allocation')}>
                  Allocate Walk-In
                </Button>
              }
            />
          ) : (
            <div className="table-responsive">
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Wait</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Desk Action</th>
                  </tr>
                </thead>
                <tbody>
                  {liveQueue.slice(0, 6).map((item) => {
                    const isLongWait = item.waitingDurationMinutes > 30 && ['CHECKED_IN', 'WAITING'].includes(item.queueStatus);
                    return (
                      <tr key={item.appointmentId}>
                        <td>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '30px',
                              height: '30px',
                              borderRadius: 'var(--radius-full)',
                              backgroundColor: '#F0FDFA',
                              color: 'var(--primary-800)',
                              fontWeight: 800,
                              fontSize: '0.82rem',
                            }}
                          >
                            {item.queueNumber}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.patientName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.patientCode}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>{item.doctorName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.doctorSpecialization}</div>
                        </td>
                        <td>
                          <span
                            style={{
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              color: isLongWait ? '#B91C1C' : 'var(--text-secondary)',
                              backgroundColor: isLongWait ? '#FEE2E2' : 'var(--bg-subtle)',
                              padding: '0.2rem 0.5rem',
                              borderRadius: 'var(--radius-sm)',
                            }}
                          >
                            {item.waitingDurationMinutes ?? 0} min
                          </span>
                        </td>
                        <td>
                          <StatusBadge status={item.queueStatus} />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {item.queueStatus !== 'IN_PROGRESS' ? (
                            <Button variant="primary" size="sm" onClick={() => handleQuickCallIn(item)}>
                              Call In
                            </Button>
                          ) : (
                            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--primary-700)' }}>
                              In Room
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Right Column: Live Stage Analytics + Front Desk Quick Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <Card title="Lobby Stage Distribution" subtitle="Current active OPD patient stages">
            <HorizontalBreakdownChart items={queueChartItems} total={liveQueue.length || undefined} />
          </Card>

          <Card title="Front Desk Quick Actions" subtitle="Direct operational workflows">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              <button
                type="button"
                className="quick-action-tile"
                onClick={() => navigate('/receptionist/patient-registration')}
              >
                <div style={{ width: '34px', height: '34px', borderRadius: 'var(--radius-md)', backgroundColor: '#F0FDFA', color: 'var(--primary-700)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserPlusIcon size={17} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)' }}>Register Walk-In Patient</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Create EHR code with duplicate detection</div>
                </div>
              </button>

              <button
                type="button"
                className="quick-action-tile"
                onClick={() => navigate('/receptionist/patient-allocation')}
              >
                <div style={{ width: '34px', height: '34px', borderRadius: 'var(--radius-md)', backgroundColor: '#EFF6FF', color: '#1D4ED8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CalendarIcon size={17} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)' }}>Allocate Consultation Slot</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Assign patient to on-duty practitioner</div>
                </div>
              </button>

              <button
                type="button"
                className="quick-action-tile"
                onClick={() => navigate('/receptionist/billing')}
              >
                <div style={{ width: '34px', height: '34px', borderRadius: 'var(--radius-md)', backgroundColor: '#ECFDF5', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CreditCardIcon size={17} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)' }}>Collect OPD Billing</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Process settlement & print receipt</div>
                </div>
              </button>
            </div>
          </Card>
        </div>
      </div>

      {/* Bottom Split: Doctor Slot Board & Recent Registrations */}
      <div className="ms-grid-2">
        {/* Doctor Slots */}
        <Card
          title="Doctor Slot Availability"
          subtitle={`Open consultation slots for ${formatDate(selectedDate)}`}
          headerAction={
            <Link to="/receptionist/doctor-availability" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-700)' }}>
              Full Roster
            </Link>
          }
        >
          <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <input
              type="date"
              className="form-input"
              aria-label="Filter roster date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              style={{ width: 'auto', flex: '1 1 140px' }}
            />
            <select
              className="form-select"
              aria-label="Filter doctor"
              value={selectedDoctorFilter}
              onChange={(e) => setSelectedDoctorFilter(e.target.value)}
              style={{ width: 'auto', flex: '1 1 180px' }}
            >
              <option value="ALL">All Practitioners</option>
              {doctorAvailabilityList.map((doc) => (
                <option key={doc.doctorId} value={doc.doctorId}>
                  {doc.doctorName} ({doc.specialization})
                </option>
              ))}
            </select>
          </div>

          {loadingSchedule ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>Refreshing doctor slots...</p>
          ) : filteredDoctors.length === 0 ? (
            <EmptyState
              icon={<ActivityIcon size={22} />}
              title="No matching doctors"
              description="No doctor availability records match the selected date filter."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {filteredDoctors.slice(0, 4).map((doc) => {
                const openSlots = Array.isArray(doc.availableSlots) ? doc.availableSlots : [];
                return (
                  <div
                    key={doc.doctorId}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-light)',
                      backgroundColor: 'var(--bg-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>{doc.doctorName}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {doc.specialization} • {doc.assignedAppointmentsCount ?? 0} booked
                        </div>
                      </div>
                      <StatusBadge status={doc.isAvailable ? 'ACTIVE' : 'INACTIVE'} />
                    </div>

                    {doc.isAvailable && openSlots.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {openSlots.slice(0, 5).map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() =>
                              navigate(
                                `/receptionist/patient-allocation?doctorId=${doc.doctorId}&date=${selectedDate}&slot=${encodeURIComponent(slot)}`
                              )
                            }
                            style={{
                              padding: '0.25rem 0.6rem',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid #CCFBF1',
                              backgroundColor: '#FFFFFF',
                              color: 'var(--primary-800)',
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {doc.isAvailable ? 'No open slots left on this date.' : 'Practitioner currently off-duty.'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Recent Patient Registrations */}
        <Card
          title="Recent Patient Registrations"
          subtitle="Latest Electronic Health Record entries"
          headerAction={
            <Link to="/receptionist/patient-management" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-700)' }}>
              Open Registry
            </Link>
          }
          noPadding
        >
          {recentPatients.length === 0 ? (
            <EmptyState
              icon={<UsersIcon size={22} />}
              title="No recent patients"
              description="Newly registered patients will appear here for rapid allocation."
            />
          ) : (
            <div className="table-responsive">
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Patient ID</th>
                    <th>Name</th>
                    <th>Contact</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPatients.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <code
                          style={{
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            backgroundColor: '#EFF6FF',
                            color: '#1D4ED8',
                            padding: '0.15rem 0.45rem',
                            borderRadius: 'var(--radius-sm)',
                          }}
                        >
                          {p.patientCode}
                        </code>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{p.fullName}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {p.age != null ? `${p.age} yrs • ` : ''}{p.gender}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{p.phoneNumber}</td>
                      <td style={{ textAlign: 'right' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            navigate(
                              `/receptionist/patient-allocation?patientId=${p.id}&patientCode=${p.patientCode}&patientName=${encodeURIComponent(p.fullName)}`
                            )
                          }
                        >
                          Allocate
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default ReceptionistDashboard;
