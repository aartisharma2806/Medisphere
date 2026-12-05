import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import receptionistService from '../../services/receptionistService';

export const ReceptionistDashboard = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  // Core state
  const [stats, setStats] = useState(null);
  const [liveQueue, setLiveQueue] = useState([]);
  const [recentPatients, setRecentPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Calendar / Schedule View state
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDoctorFilter, setSelectedDoctorFilter] = useState('ALL');
  const [doctorAvailabilityList, setDoctorAvailabilityList] = useState([]);
  const [loadingCalendar, setLoadingCalendar] = useState(false);

  // Time-aware greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const displayName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ''}`.trim()
    : user?.user_metadata?.first_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
      : 'Reception Desk';

  // Formatted date string
  const formattedToday = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  // Fetch all live dashboard data from actual backend APIs
  const fetchDashboardData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      // 1. Dashboard summary stats & today's appointment list
      const dashboardData = await receptionistService.getDashboard();
      setStats(dashboardData);

      // 2. Real-time active lobby queue
      const queueData = await receptionistService.getPatientQueue('ACTIVE');
      setLiveQueue(queueData || []);

      // 3. Recent patient intake records from database
      const patientsData = await receptionistService.searchPatients('');
      setRecentPatients((patientsData || []).slice(0, 5));

      // 4. Doctor availability schedules
      const availData = await receptionistService.getDoctorAvailability(selectedDate);
      setDoctorAvailabilityList(availData || []);
    } catch (err) {
      console.error('[MediSphere] Failed to load dashboard data:', err);
      setError(err.response?.data?.message || err.message || 'Unable to sync hospital operational metrics with server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Update schedule view when date or doctor filter changes
  useEffect(() => {
    const fetchScheduleData = async () => {
      setLoadingCalendar(true);
      try {
        const data = await receptionistService.getDoctorAvailability(selectedDate);
        setDoctorAvailabilityList(data || []);
      } catch (err) {
        console.warn('Failed to load schedule for date:', err);
      } finally {
        setLoadingCalendar(false);
      }
    };
    fetchScheduleData();
  }, [selectedDate]);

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
        return { bg: '#e0f2fe', text: '#0369a1', border: '#bae6fd', label: 'Checked In' };
      case 'WAITING':
        return { bg: '#fef3c7', text: '#92400e', border: '#fde68a', label: 'Waiting in Lobby' };
      case 'IN_PROGRESS':
        return { bg: '#ede9fe', text: '#5b21b6', border: '#ddd6fe', label: 'In Consultation' };
      case 'COMPLETED':
        return { bg: '#dcfce7', text: '#166534', border: '#bbf7d0', label: 'Completed' };
      case 'CANCELLED':
        return { bg: '#fee2e2', text: '#991b1b', border: '#fecaca', label: 'Cancelled' };
      case 'CONFIRMED':
        return { bg: '#dbeafe', text: '#1e40af', border: '#bfdbfe', label: 'Confirmed' };
      case 'SCHEDULED':
      default:
        return { bg: '#f1f5f9', text: '#475569', border: '#e2e8f0', label: 'Scheduled' };
    }
  };

  // Quick check-in action from queue
  const handleQuickCheckIn = async (appointmentId) => {
    try {
      await receptionistService.updateAppointmentStatus(appointmentId, 'IN_PROGRESS');
      fetchDashboardData(true);
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Unable to update status.');
    }
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* C. Compact Welcome Section with Single Prominent Primary CTA */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          paddingBottom: '0.25rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
            {getGreeting()}, {displayName}
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: '0.2rem 0 0', fontWeight: 400 }}>
            Here's your hospital operations overview for today • <span style={{ color: '#0d9488', fontWeight: 600 }}>{formattedToday}</span>
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => fetchDashboardData(true)}
            disabled={loading || refreshing}
            title="Sync metrics with backend"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.5rem 0.85rem',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              color: '#475569',
              fontSize: '0.825rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
          >
            <svg
              width="14"
              height="14"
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
            <span>{refreshing ? 'Syncing...' : 'Sync Live'}</span>
          </button>

          {/* Prominent Single Primary CTA */}
          <Button
            variant="primary"
            onClick={() => navigate('/receptionist/patient-allocation')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.5rem 1.15rem',
              fontWeight: 600,
              fontSize: '0.85rem',
              backgroundColor: '#0d9488',
              borderRadius: '8px',
              boxShadow: '0 1px 3px rgba(13, 148, 136, 0.25)',
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>+ New Appointment</span>
          </Button>
        </div>
      </div>

      {/* Error State Banner */}
      {error && (
        <div
          style={{
            padding: '0.85rem 1.25rem',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fee2e2',
            color: '#b91c1c',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.875rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchDashboardData(true)}
            style={{
              padding: '0.3rem 0.75rem',
              backgroundColor: '#ffffff',
              border: '1px solid #fca5a5',
              borderRadius: '6px',
              color: '#b91c1c',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* Loading State Skeleton */}
      {loading ? (
        <div style={{ padding: '4rem 2rem', textAlign: 'center', backgroundColor: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
          <LoadingSpinner />
          <p style={{ marginTop: '0.85rem', color: '#64748b', fontWeight: 500, fontSize: '0.9rem' }}>
            Loading hospital operational metrics and patient queue...
          </p>
        </div>
      ) : (
        <>
          {/* D. Four Compact KPI Cards in a Single Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '1rem',
            }}
          >
            {/* 1. Total Patients */}
            <div className="kpi-card-v2">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Total Patients
                  </span>
                  <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0 0.1rem' }}>
                    {stats?.totalRegisteredPatients !== undefined ? stats.totalRegisteredPatients : 0}
                  </div>
                </div>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: '#e0f2fe',
                    color: '#0284c7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </div>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#0284c7', fontWeight: 600, marginTop: '0.35rem' }}>
                {stats?.totalRegisteredPatients === 0 ? 'No registered patients yet' : 'Active Electronic Health Records'}
              </div>
            </div>

            {/* 2. Today's Appointments */}
            <div className="kpi-card-v2">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Today's Appointments
                  </span>
                  <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0 0.1rem' }}>
                    {stats?.todayAppointments !== undefined ? stats.todayAppointments : 0}
                  </div>
                </div>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: '#f0fdf4',
                    color: '#16a34a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </div>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600, marginTop: '0.35rem' }}>
                {stats?.todayAppointments === 0 ? 'No consultations scheduled today' : 'Scheduled for today'}
              </div>
            </div>

            {/* 3. Waiting Patients */}
            <div className="kpi-card-v2">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Waiting Patients
                  </span>
                  <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#d97706', margin: '0.25rem 0 0.1rem' }}>
                    {stats?.waitingPatients !== undefined ? stats.waitingPatients : liveQueue.length}
                  </div>
                </div>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: '#fef3c7',
                    color: '#d97706',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 600, marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                {(stats?.waitingPatients > 0 || liveQueue.length > 0) && (
                  <span className="pulse-dot" style={{ backgroundColor: '#d97706' }} />
                )}
                <span>
                  {(stats?.waitingPatients === 0 && liveQueue.length === 0)
                    ? 'Lobby queue is clear'
                    : 'In lobby awaiting room'}
                </span>
              </div>
            </div>

            {/* 4. Available Doctors */}
            <div className="kpi-card-v2">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Available Doctors
                  </span>
                  <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0d9488', margin: '0.25rem 0 0.1rem' }}>
                    {stats?.availableDoctors !== undefined ? stats.availableDoctors : 0}
                  </div>
                </div>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: '#f0fdfa',
                    color: '#0d9488',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
                    <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
                  </svg>
                </div>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#0d9488', fontWeight: 600, marginTop: '0.35rem' }}>
                {stats?.availableDoctors === 0 ? 'No doctors marked on-duty' : 'On-duty practitioners'}
              </div>
            </div>
          </div>

          {/* E. Main Dashboard Workspace (Balanced Two-Column Operational Layout) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {/* LEFT COLUMN: Today's Appointments */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              {/* Header */}
              <div
                style={{
                  padding: '0.85rem 1.15rem',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#ffffff',
                }}
              >
                <div>
                  <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                    Today's Consultations
                  </h2>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    {stats?.todayAppointmentsList?.length ?? 0} scheduled sessions
                  </span>
                </div>
                <Link
                  to="/receptionist/appointments"
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: '#0d9488',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.2rem',
                  }}
                >
                  <span>View All</span>
                  <span>→</span>
                </Link>
              </div>

              {/* Table / List */}
              <div style={{ flex: 1, overflowX: 'auto' }}>
                {(!stats?.todayAppointmentsList || stats.todayAppointmentsList.length === 0) ? (
                  <div style={{ padding: '1.75rem 1.25rem', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px dashed #e2e8f0', margin: '1rem' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#f0fdfa', color: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.5rem' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                      </svg>
                    </div>
                    <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '0.85rem' }}>No Consultations Scheduled Today</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>Walk-in patients can be allocated an open slot immediately</div>
                  </div>
                ) : (
                  <table className="saas-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Patient</th>
                        <th>Doctor</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.todayAppointmentsList.slice(0, 5).map((appt) => {
                        const badge = getStatusBadge(appt.status);
                        return (
                          <tr key={appt.id || appt.appointmentNumber}>
                            <td style={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                              {formatTime(appt.scheduledStartTime)}
                            </td>
                            <td>
                              <div style={{ fontWeight: 600, color: '#0f172a' }}>{appt.patientName}</div>
                              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{appt.patientCode}</div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 500, color: '#334155' }}>{appt.doctorName}</div>
                              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{appt.doctorSpecialization}</div>
                            </td>
                            <td>
                              <span
                                style={{
                                  display: 'inline-block',
                                  padding: '0.15rem 0.5rem',
                                  borderRadius: '9999px',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  backgroundColor: badge.bg,
                                  color: badge.text,
                                  border: `1px solid ${badge.border}`,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {badge.label}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <Link
                                to={`/receptionist/appointments?search=${encodeURIComponent(appt.patientCode || appt.patientName)}`}
                                style={{
                                  padding: '0.25rem 0.6rem',
                                  borderRadius: '6px',
                                  backgroundColor: '#f8fafc',
                                  border: '1px solid #e2e8f0',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  color: '#334155',
                                  textDecoration: 'none',
                                }}
                              >
                                Details
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Live Patient Queue (Improved with Token #, Wait Time, Doctor, Status, and Action) */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              {/* Header */}
              <div
                style={{
                  padding: '0.85rem 1.15rem',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#ffffff',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="pulse-dot" style={{ backgroundColor: '#10b981' }} />
                  <div>
                    <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                      Live Patient Queue
                    </h2>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      {liveQueue.length} patient{liveQueue.length !== 1 ? 's' : ''} in lobby
                    </span>
                  </div>
                </div>
                <Link
                  to="/receptionist/queue"
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: '#0d9488',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.2rem',
                  }}
                >
                  <span>Manage Queue</span>
                  <span>→</span>
                </Link>
              </div>

              {/* Table / List */}
              <div style={{ flex: 1, overflowX: 'auto' }}>
                {liveQueue.length === 0 ? (
                  <div style={{ padding: '1.75rem 1.25rem', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px dashed #e2e8f0', margin: '1rem' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.5rem' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                      </svg>
                    </div>
                    <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '0.85rem' }}>Lobby Queue Clear</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>No patients currently waiting in reception lobby</div>
                  </div>
                ) : (
                  <table className="saas-table">
                    <thead>
                      <tr>
                        <th style={{ width: '45px' }}>Token #</th>
                        <th>Patient</th>
                        <th>Assigned Doctor</th>
                        <th>Waiting Duration</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Lobby Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {liveQueue.slice(0, 5).map((item) => {
                        const isLongWait = item.waitingDurationMinutes >= 20;
                        const statusBadge = getStatusBadge(item.queueStatus);

                        return (
                          <tr key={item.appointmentId}>
                            <td>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  width: '26px',
                                  height: '26px',
                                  borderRadius: '50%',
                                  backgroundColor: item.queueStatus === 'IN_PROGRESS' ? '#ede9fe' : '#f0fdfa',
                                  color: item.queueStatus === 'IN_PROGRESS' ? '#6d28d9' : '#0d9488',
                                  fontWeight: 800,
                                  fontSize: '0.75rem',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  border: '1px solid #ccfbf1',
                                }}
                              >
                                #{item.queueNumber}
                              </span>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600, color: '#0f172a' }}>{item.patientName}</div>
                              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{item.patientCode}</div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 500, color: '#334155' }}>{item.doctorName}</div>
                              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{item.doctorSpecialization}</div>
                            </td>
                            <td>
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: 600,
                                  color: isLongWait ? '#dc2626' : '#475569',
                                  backgroundColor: isLongWait ? '#fee2e2' : '#f1f5f9',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  display: 'inline-block',
                                }}
                              >
                                {item.waitingDurationMinutes} min
                              </span>
                            </td>
                            <td>
                              <span
                                style={{
                                  display: 'inline-block',
                                  padding: '0.15rem 0.5rem',
                                  borderRadius: '9999px',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  backgroundColor: statusBadge.bg,
                                  color: statusBadge.text,
                                  border: `1px solid ${statusBadge.border}`,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {statusBadge.label}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              {item.queueStatus !== 'IN_PROGRESS' ? (
                                <button
                                  type="button"
                                  onClick={() => handleQuickCheckIn(item.appointmentId)}
                                  style={{
                                    padding: '0.25rem 0.6rem',
                                    borderRadius: '6px',
                                    backgroundColor: '#0d9488',
                                    color: '#ffffff',
                                    border: 'none',
                                    fontSize: '0.75rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                  }}
                                >
                                  Call In
                                </button>
                              ) : (
                                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#6d28d9' }}>In Room</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>

          {/* 4. Improved Doctor Availability & Consultation Schedules */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
              padding: '1.25rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.85rem',
                marginBottom: '1rem',
                borderBottom: '1px solid #f1f5f9',
                paddingBottom: '0.85rem',
              }}
            >
              <div>
                <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                  Doctor Availability & Consultation Schedules
                </h2>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  On-duty clinical roster and open consultation booking windows
                </span>
              </div>

              {/* Date & Doctor Selection Toolbar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    fontSize: '0.825rem',
                    color: '#0f172a',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                  }}
                />

                <select
                  value={selectedDoctorFilter}
                  onChange={(e) => setSelectedDoctorFilter(e.target.value)}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    fontSize: '0.825rem',
                    color: '#0f172a',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                  }}
                >
                  <option value="ALL">All Consulting Doctors</option>
                  {doctorAvailabilityList.map((doc) => (
                    <option key={doc.doctorId} value={doc.doctorId}>
                      {doc.doctorName} ({doc.specialization})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#f8fafc',
                    color: '#475569',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Today
                </button>
              </div>
            </div>

            {loadingCalendar ? (
              <div style={{ padding: '2rem', textAlign: 'center' }}>
                <LoadingSpinner />
                <span style={{ fontSize: '0.825rem', color: '#64748b', display: 'block', marginTop: '0.5rem' }}>
                  Loading schedule slots...
                </span>
              </div>
            ) : doctorAvailabilityList.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px dashed #e2e8f0' }}>
                <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 500 }}>
                  No doctor availability recorded for the selected date. Check another consultation date.
                </span>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '1rem' }}>
                {doctorAvailabilityList
                  .filter((doc) => selectedDoctorFilter === 'ALL' || doc.doctorId === selectedDoctorFilter)
                  .map((doc) => {
                    const isAvailable = Boolean(doc.isAvailable);
                    return (
                      <div
                        key={doc.doctorId}
                        style={{
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          padding: '0.85rem 1rem',
                          backgroundColor: isAvailable ? '#ffffff' : '#fcfcfc',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '0.65rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f172a' }}>{doc.doctorName}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                              {doc.specialization} • Fee: ₹{doc.consultationFee ?? 0}
                            </div>
                          </div>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: isAvailable ? '#dcfce7' : '#fee2e2',
                              color: isAvailable ? '#166534' : '#991b1b',
                            }}
                          >
                            {isAvailable ? 'On-Duty' : 'Off-Duty'}
                          </span>
                        </div>

                        {/* Open Consultation Slots */}
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                              Available Booking Slots ({doc.availableSlots?.length ?? 0}):
                            </span>
                            <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              {doc.assignedAppointmentsCount ?? 0} booked
                            </span>
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                            {(!doc.availableSlots || doc.availableSlots.length === 0) ? (
                              <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontStyle: 'italic' }}>
                                No open slots available on this date
                              </span>
                            ) : (
                              doc.availableSlots.slice(0, 5).map((slot) => (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() =>
                                    navigate(
                                      `/receptionist/patient-allocation?doctorId=${doc.doctorId}&date=${selectedDate}&slot=${encodeURIComponent(slot)}`
                                    )
                                  }
                                  title={`Book consultation at ${slot}`}
                                  style={{
                                    padding: '0.15rem 0.45rem',
                                    borderRadius: '4px',
                                    backgroundColor: '#f0fdfa',
                                    border: '1px solid #ccfbf1',
                                    color: '#0f766e',
                                    fontSize: '0.72rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    transition: 'all 0.1s ease',
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = '#0d9488';
                                    e.currentTarget.style.color = '#ffffff';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = '#f0fdfa';
                                    e.currentTarget.style.color = '#0f766e';
                                  }}
                                >
                                  {slot}
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* 5. Recent Patient Registrations Section & Quick Actions */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {/* Recent Patient Registrations */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  padding: '0.85rem 1.15rem',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                    Recent Patient Registrations
                  </h2>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Latest hospital patient enrollments</span>
                </div>
                <Link
                  to="/receptionist/patient-management"
                  style={{ fontSize: '0.78rem', fontWeight: 600, color: '#0d9488', textDecoration: 'none' }}
                >
                  View Registry →
                </Link>
              </div>

              <div style={{ flex: 1, overflowX: 'auto' }}>
                {recentPatients.length === 0 ? (
                  <div style={{ padding: '1.75rem 1.25rem', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px dashed #e2e8f0', margin: '1rem' }}>
                    <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '0.85rem' }}>No Recent Registrations</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>New walk-in patients will appear here upon registration</div>
                  </div>
                ) : (
                  <table className="saas-table">
                    <thead>
                      <tr>
                        <th>Patient ID</th>
                        <th>Name</th>
                        <th>Contact</th>
                        <th>Blood Group</th>
                        <th style={{ textAlign: 'right' }}>Intake</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentPatients.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <span
                              style={{
                                fontFamily: 'monospace',
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                color: '#0369a1',
                                backgroundColor: '#e0f2fe',
                                padding: '2px 6px',
                                borderRadius: '4px',
                              }}
                            >
                              {p.patientCode}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: '#0f172a' }}>{p.fullName}</div>
                            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                              {p.age != null ? `${p.age} yrs • ` : ''}
                              {p.gender}
                            </div>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: '#334155' }}>{p.phoneNumber}</td>
                          <td>
                            {p.bloodGroup ? (
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  backgroundColor: '#fee2e2',
                                  color: '#991b1b',
                                  padding: '1px 6px',
                                  borderRadius: '9999px',
                                }}
                              >
                                {p.bloodGroup}
                              </span>
                            ) : (
                              <span style={{ color: '#cbd5e1' }}>--</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                navigate(
                                  `/receptionist/patient-allocation?patientId=${p.id}&patientCode=${p.patientCode}&patientName=${encodeURIComponent(
                                    p.fullName
                                  )}`
                                )
                              }
                              style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                            >
                              Allocate
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                padding: '1.15rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.2rem' }}>
                  Reception Quick Actions
                </h2>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  Direct shortcuts to front desk operational workflows
                </span>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '0.75rem',
                    marginTop: '1rem',
                  }}
                >
                  {/* 1. Register Patient */}
                  <div
                    className="quick-action-tile"
                    onClick={() => navigate('/receptionist/patient-registration')}
                  >
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '8px',
                        backgroundColor: '#f0fdfa',
                        color: '#0d9488',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="8.5" cy="7" r="4" />
                        <line x1="20" y1="8" x2="20" y2="14" />
                        <line x1="23" y1="11" x2="17" y2="11" />
                      </svg>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.825rem' }}>Register Patient</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>New patient intake</div>
                    </div>
                  </div>

                  {/* 2. Book Appointment */}
                  <div
                    className="quick-action-tile"
                    onClick={() => navigate('/receptionist/patient-allocation')}
                  >
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '8px',
                        backgroundColor: '#eff6ff',
                        color: '#2563eb',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.825rem' }}>Book Appointment</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Schedule consultation</div>
                    </div>
                  </div>

                  {/* 3. Allocate Patient */}
                  <div
                    className="quick-action-tile"
                    onClick={() => navigate('/receptionist/patient-allocation')}
                  >
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '8px',
                        backgroundColor: '#ede9fe',
                        color: '#7c3aed',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                        <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
                        <path d="M9 14l2 2 4-4" />
                      </svg>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.825rem' }}>Allocate Patient</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Assign doctor slot</div>
                    </div>
                  </div>

                  {/* 4. View Patient Queue */}
                  <div
                    className="quick-action-tile"
                    onClick={() => navigate('/receptionist/queue')}
                  >
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '8px',
                        backgroundColor: '#fef3c7',
                        color: '#d97706',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.825rem' }}>View Patient Queue</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Monitor live tokens</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Station Badge */}
              <div
                style={{
                  marginTop: '1rem',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#f8fafc',
                  borderRadius: '6px',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.78rem',
                  color: '#64748b',
                }}
              >
                <span>Verified Front Desk Station: <strong>Active Duty</strong></span>
                <span style={{ color: '#0d9488', fontWeight: 600 }}>● Connected to Supabase</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ReceptionistDashboard;
