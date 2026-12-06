import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import patientService from '../../services/patientService';
import { ROUTES } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import StatusBadge from '../../components/common/StatusBadge';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import DashboardSkeleton from '../../components/common/SkeletonLoader';
import { ProportionDonutChart } from '../../components/common/DataChart';
import {
  CalendarIcon,
  CalendarPlusIcon,
  CheckCircleIcon,
  ClockIcon,
  DocumentIcon,
  FlaskIcon,
  PillIcon,
} from '../../components/common/Icons';

export const PatientDashboard = () => {
  const { user, profile } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await patientService.getDashboard();
      setDashboardData(data);
    } catch (err) {
      console.error('Failed to load patient dashboard overview:', err);
      setError(err.response?.data?.message || 'Unable to connect to MediSphere server. Please retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const patientName =
    dashboardData?.fullName ||
    (profile?.firstName ? `${profile.firstName} ${profile.lastName || ''}`.trim() : '') ||
    user?.user_metadata?.first_name ||
    'Patient';

  const patientCode = dashboardData?.patientCode || 'PAT-PENDING';
  const upcomingAppt = dashboardData?.nextUpcomingAppointment;

  const upcomingCount = dashboardData?.upcomingAppointmentsCount ?? 0;
  const completedCount = dashboardData?.completedAppointmentsCount ?? 0;
  const rxCount = dashboardData?.activePrescriptionsCount ?? 0;
  const labCount = dashboardData?.availableLabReportsCount ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Patient Health Portal"
        title={`Welcome back, ${patientName}`}
        subtitle="Manage your scheduled visits, clinical records, medications, and diagnostic updates."
        actions={
          <>
            <span
              style={{
                fontSize: '0.82rem',
                fontWeight: 700,
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--navy-900)',
                padding: '0.45rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-strong)',
                fontFamily: 'monospace',
              }}
            >
              ID: {patientCode}
            </span>
            <Link to={ROUTES.PATIENT_COMPLETE_PROFILE ? '/patient/book-appointment' : '/patient/book-appointment'} className="btn btn-primary btn-sm">
              <CalendarPlusIcon size={16} />
              Book Appointment
            </Link>
          </>
        }
      />

      {loading ? (
        <DashboardSkeleton cards={4} />
      ) : error ? (
        <ErrorState title="Dashboard Synchronization Error" message={error} onRetry={fetchDashboardData} retryLabel="Retry Connection" />
      ) : (
        <>
          {dashboardData && dashboardData.isProfileComplete === false && (
            <div
              className="alert alert-warning"
              role="status"
              style={{ alignItems: 'center', flexWrap: 'wrap' }}
            >
              <div className="alert-content" style={{ flexDirection: 'column', gap: '0.2rem' }}>
                <strong style={{ color: 'var(--navy-900)' }}>Complete Your Patient Health Profile</strong>
                <span>
                  Emergency contact and demographic details help clinicians and front-desk staff serve you faster. Already visited in person? You can link an existing walk-in record.
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <Link to={ROUTES.PATIENT_LINK_WALKIN} className="btn btn-outline btn-sm">
                  Link Walk-In Record
                </Link>
                <Link to={ROUTES.PATIENT_COMPLETE_PROFILE} className="btn btn-primary btn-sm">
                  Complete Profile →
                </Link>
              </div>
            </div>
          )}

          {/* KPI Strip */}
          <div className="ms-kpi-grid">
            <StatCard
              label="Upcoming Consultations"
              value={upcomingCount}
              sublabel="Scheduled & confirmed visits"
              tone="teal"
              icon={<CalendarIcon />}
            />
            <StatCard
              label="Completed Visits"
              value={completedCount}
              sublabel="Past outpatient consultations"
              tone="success"
              icon={<CheckCircleIcon />}
            />
            <StatCard
              label="Active Prescriptions"
              value={rxCount}
              sublabel={rxCount > 0 ? 'Medication courses active' : 'No active prescriptions'}
              tone="indigo"
              icon={<PillIcon />}
            />
            <StatCard
              label="Diagnostic Reports"
              value={labCount}
              sublabel="Recorded diagnostic panels"
              tone="navy"
              icon={<FlaskIcon />}
            />
          </div>

          {/* Primary Clinical Row */}
          <div className="ms-grid-asymmetric" style={{ marginBottom: '1.35rem' }}>
            <Card
              title="Next Upcoming Consultation"
              subtitle="Your closest reserved appointment"
              headerAction={upcomingAppt ? <StatusBadge status={upcomingAppt.status} /> : null}
            >
              {upcomingAppt ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--primary-50)',
                        border: '1px solid var(--primary-200)',
                        color: 'var(--primary-700)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        flexShrink: 0,
                      }}
                    >
                      Dr
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '1.025rem', fontWeight: 700, color: 'var(--navy-900)' }}>
                        {upcomingAppt.doctorName}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--primary-700)', fontWeight: 600 }}>
                        {upcomingAppt.specialization || 'Attending Physician'}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: 'var(--bg-page)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.875rem 1rem',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, color: 'var(--navy-900)', fontSize: '0.9rem' }}>
                      <ClockIcon size={16} />
                      <span>{formatDateTime(upcomingAppt.scheduledStartTime)}</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Reason: {upcomingAppt.reasonForVisit || 'General Clinical Consultation'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                      Reference: #{upcomingAppt.appointmentNumber}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <Link to="/patient/appointments" className="btn btn-primary btn-sm">
                      Manage Appointments
                    </Link>
                    <Link to="/patient/book-appointment" className="btn btn-outline btn-sm">
                      Book Another Visit
                    </Link>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={<CalendarIcon size={22} />}
                  title="No upcoming consultations"
                  description="You do not have an active visit booked. Select a physician and an open 30-minute time slot anytime."
                  action={
                    <Link to="/patient/book-appointment" className="btn btn-primary btn-sm">
                      Schedule a Visit
                    </Link>
                  }
                />
              )}
            </Card>

            <Card title="Care Activity Breakdown" subtitle="Summary of records in your health account">
              <ProportionDonutChart
                centerLabel="Records"
                centerValue={upcomingCount + completedCount + rxCount + labCount}
                emptyText="Your care distribution will appear here once you book visits or receive prescriptions."
                segments={[
                  { label: 'Upcoming Visits', value: upcomingCount, color: '#0D9488' },
                  { label: 'Completed Visits', value: completedCount, color: '#15803D' },
                  { label: 'Active Prescriptions', value: rxCount, color: '#4F46E5' },
                  { label: 'Lab Reports', value: labCount, color: '#10243A' },
                ]}
              />
            </Card>
          </div>

          {/* Quick Services Grid */}
          <div className="ms-grid-2" style={{ marginBottom: '1.35rem' }}>
            <Card title="Quick Health Services" subtitle="Jump directly to portal modules">
              <div className="ms-form-grid-2">
                <Link to="/patient/book-appointment" className="quick-action-tile">
                  <CalendarPlusIcon size={20} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--navy-900)' }}>Book Consultation</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Live specialist slots</div>
                  </div>
                </Link>

                <Link to="/patient/prescriptions" className="quick-action-tile">
                  <PillIcon size={20} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--navy-900)' }}>Prescriptions</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Orders & print Rx</div>
                  </div>
                </Link>

                <Link to="/patient/medical-records" className="quick-action-tile">
                  <DocumentIcon size={20} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--navy-900)' }}>Medical Records</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Diagnoses & care notes</div>
                  </div>
                </Link>

                <Link to="/patient/doctors" className="quick-action-tile">
                  <CheckCircleIcon size={20} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--navy-900)' }}>My Doctors</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Clinician directory</div>
                  </div>
                </Link>
              </div>
            </Card>

            <Card
              title="Recent Health Activity Timeline"
              subtitle="Latest synced events across appointments, prescriptions & diagnostics"
              headerAction={
                <Link to="/patient/notifications" className="btn btn-ghost btn-sm">
                  View Alerts →
                </Link>
              }
            >
              {dashboardData?.recentActivities && dashboardData.recentActivities.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {dashboardData.recentActivities.slice(0, 6).map((act, idx) => (
                    <div
                      key={act.id || act.referenceId || idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        flexWrap: 'wrap',
                        padding: '0.75rem 0.9rem',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-page)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: '1 1 200px' }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--navy-900)' }}>{act.title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{act.description}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {formatDateTime(act.timestamp)}
                        </span>
                        <StatusBadge status={act.status} showDot={false} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No recent clinical events"
                  description="Your consultations, prescriptions, and laboratory orders will automatically appear here once created."
                />
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default PatientDashboard;
