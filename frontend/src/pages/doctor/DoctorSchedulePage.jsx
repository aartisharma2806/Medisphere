import React, { useState, useEffect, useCallback } from 'react';
import { doctorService } from '../../services/doctorService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { HorizontalBreakdownChart } from '../../components/common/DataChart';
import { CalendarIcon, ClockIcon, CheckCircleIcon, RefreshIcon } from '../../components/common/Icons';
import { toLocalDateString, shiftLocalDate, formatDate, formatTime } from '../../utils/formatters';

const DoctorSchedulePage = () => {
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateString());
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAppt, setSelectedAppt] = useState(null);

  const fetchSchedule = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await doctorService.getSchedule(selectedDate);
      setSchedule(data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load your daily schedule.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);

  const totalSlots = schedule?.totalSlots ?? 0;
  const bookedSlots = schedule?.bookedSlots ?? 0;
  const availableSlots = schedule?.availableSlots ?? 0;
  const bookedAppointments = Array.isArray(schedule?.bookedAppointments)
    ? schedule.bookedAppointments
    : [];
  const openSlotTimes = Array.isArray(schedule?.openSlotTimes) ? schedule.openSlotTimes : [];

  const todayStr = toLocalDateString();

  return (
    <div>
      <PageHeader
        title="Schedule & Availability"
        subtitle={`Review appointment slots and daily clinical capacity for ${formatDate(selectedDate, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}.`}
        actions={
          <Button variant="secondary" size="sm" onClick={fetchSchedule} disabled={loading}>
            <RefreshIcon size={15} />
            Refresh
          </Button>
        }
      />

      {/* Date Navigation Bar */}
      <Card style={{ marginBottom: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedDate((d) => shiftLocalDate(d, -1))}
            >
              Previous Day
            </Button>
            <Button
              variant={selectedDate === todayStr ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setSelectedDate(todayStr)}
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedDate((d) => shiftLocalDate(d, 1))}
            >
              Next Day
            </Button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <label
              htmlFor="doctor-schedule-date"
              style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}
            >
              Jump to date:
            </label>
            <input
              id="doctor-schedule-date"
              type="date"
              className="form-input"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              style={{ width: 'auto' }}
            />
          </div>
        </div>
      </Card>

      {loading ? (
        <DashboardSkeleton cards={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchSchedule} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Daily KPI Summary */}
          <div className="ms-kpi-grid" style={{ marginBottom: 0 }}>
            <StatCard
              title="Total Schedule Windows"
              value={totalSlots}
              subtitle="Configured consultation blocks"
              icon={<CalendarIcon size={20} />}
              tone="navy"
            />
            <StatCard
              title="Booked Consultations"
              value={bookedSlots}
              subtitle="Scheduled patient visits"
              icon={<ClockIcon size={20} />}
              tone="warning"
            />
            <StatCard
              title="Open Slot Windows"
              value={availableSlots}
              subtitle="Ready for intake allocation"
              icon={<CheckCircleIcon size={20} />}
              tone="teal"
            />
          </div>

          {/* Capacity & Booked Sessions Split */}
          <div className="ms-grid-asymmetric">
            {/* Booked Appointments */}
            <Card
              title="Booked Consultations"
              subtitle={`${bookedAppointments.length} appointment${bookedAppointments.length === 1 ? '' : 's'} scheduled for ${formatDate(selectedDate)}`}
              noPadding
            >
              {bookedAppointments.length === 0 ? (
                <EmptyState
                  icon={<CalendarIcon size={24} />}
                  title="No booked visits on this date"
                  description="Your calendar has no scheduled patient appointments for this day."
                />
              ) : (
                <div style={{ divideY: '1px solid var(--border-light)' }}>
                  {bookedAppointments.map((appt, index) => (
                    <div
                      key={appt.id || index}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        flexWrap: 'wrap',
                        padding: '1rem 1.25rem',
                        borderBottom:
                          index < bookedAppointments.length - 1
                            ? '1px solid var(--border-light)'
                            : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        <div
                          style={{
                            minWidth: '88px',
                            padding: '0.45rem 0.7rem',
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: '#F0FDFA',
                            border: '1px solid #CCFBF1',
                            textAlign: 'center',
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            color: 'var(--primary-800)',
                          }}
                        >
                          {formatTime(appt.scheduledStartTime)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.92rem' }}>
                            {appt.patientName || 'Patient'}
                            {appt.patientCode && (
                              <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: '0.8rem', marginLeft: '0.4rem' }}>
                                ({appt.patientCode})
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                            {appt.reasonForVisit || 'General Clinical Consultation'}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <StatusBadge status={appt.status} />
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedAppt(appt)}
                        >
                          View Details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Right column: Daily Slot Utilization Chart + Open Slots */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <Card title="Daily Slot Utilization" subtitle="Booked vs open consultation windows">
                <HorizontalBreakdownChart
                  items={[
                    { label: 'Booked Visits', count: bookedSlots, color: '#D97706' },
                    { label: 'Open Windows', count: availableSlots, color: '#0D9488' },
                  ]}
                  total={totalSlots || undefined}
                />
              </Card>

              <Card
                title="Available Open Windows"
                subtitle="Unbooked time slots eligible for patient allocation"
              >
                {openSlotTimes.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    No open time slots remain for this date.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {openSlotTimes.map((slot, idx) => (
                      <span
                        key={idx}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          padding: '0.45rem 0.85rem',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: '#ECFDF5',
                          border: '1px solid #A7F3D0',
                          color: '#047857',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                        }}
                      >
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: '#10B981',
                          }}
                        />
                        {slot}
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* Appointment Details Modal */}
      <Modal
        isOpen={Boolean(selectedAppt)}
        onClose={() => setSelectedAppt(null)}
        title={`Appointment ${selectedAppt?.appointmentNumber || ''}`}
        subtitle={selectedAppt?.patientName || 'Patient Visit'}
        size="sm"
        footer={
          <Button variant="primary" size="sm" onClick={() => setSelectedAppt(null)}>
            Close
          </Button>
        }
      >
        {selectedAppt && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Patient: </span>
              <strong style={{ color: 'var(--text-main)' }}>
                {selectedAppt.patientName} {selectedAppt.patientCode ? `(${selectedAppt.patientCode})` : ''}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Time Window: </span>
              <strong style={{ color: 'var(--text-main)' }}>
                {formatTime(selectedAppt.scheduledStartTime)}
                {selectedAppt.scheduledEndTime ? ` – ${formatTime(selectedAppt.scheduledEndTime)}` : ''}
              </strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Status: </span>
              <StatusBadge status={selectedAppt.status} />
            </div>
            <div
              style={{
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-light)',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                Reason for Visit
              </div>
              <div style={{ color: 'var(--text-main)' }}>
                {selectedAppt.reasonForVisit || 'General Visit'}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DoctorSchedulePage;
