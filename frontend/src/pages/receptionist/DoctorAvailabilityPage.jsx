import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { ActivityIcon, RefreshIcon, PlusIcon, ClockIcon } from '../../components/common/Icons';
import { toLocalDateString, formatCurrency } from '../../utils/formatters';

const DEPARTMENTS = [
  'ALL',
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'Orthopedics',
  'General Medicine',
  'Dermatology',
  'Oncology',
  'Gynecology',
  'ENT',
];

export const DoctorAvailabilityPage = () => {
  const navigate = useNavigate();

  const [selectedDate, setSelectedDate] = useState(() => toLocalDateString());
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAvailability = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await receptionistService.getDoctorAvailability(selectedDate, selectedDepartment);
      setDoctors(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load doctor availability.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, selectedDepartment]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  const handleBookSlot = (doctorId, slot) => {
    navigate(
      `/receptionist/patient-allocation?doctorId=${doctorId}&date=${selectedDate}&slot=${encodeURIComponent(slot)}`
    );
  };

  return (
    <div>
      <PageHeader
        title="Doctor Rosters & Availability"
        subtitle="Inspect on-duty medical practitioners, consultation hours, booking workloads, and open time slots."
        actions={
          <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-allocation')}>
            <PlusIcon size={15} />
            Allocate Patient
          </Button>
        }
      />

      {/* Filter Bar */}
      <Card style={{ marginBottom: '1.25rem' }}>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div className="filter-group" style={{ minWidth: '180px' }}>
            <label htmlFor="avail-date" className="form-label" style={{ marginBottom: '0.35rem' }}>
              Consultation Date
            </label>
            <input
              id="avail-date"
              type="date"
              className="form-input"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
            />
          </div>

          <div className="filter-group" style={{ minWidth: '210px' }}>
            <label htmlFor="avail-dept" className="form-label" style={{ marginBottom: '0.35rem' }}>
              Department / Specialization
            </label>
            <select
              id="avail-dept"
              className="form-select"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept === 'ALL' ? 'All Departments' : dept}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <Button variant="secondary" size="sm" onClick={fetchAvailability} disabled={loading}>
              <RefreshIcon size={15} />
              Refresh Roster
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedDate(toLocalDateString());
                setSelectedDepartment('ALL');
              }}
            >
              Today&apos;s Schedule
            </Button>
          </div>
        </div>
      </Card>

      {error && (
        <div style={{ marginBottom: '1.25rem' }}>
          <ErrorState message={error} onRetry={fetchAvailability} />
        </div>
      )}

      {loading ? (
        <DashboardSkeleton cards={3} />
      ) : doctors.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ActivityIcon size={26} />}
            title="No doctors match the current filters"
            description="Try choosing All Departments or checking another consultation date."
            action={
              <Button variant="secondary" size="sm" onClick={() => setSelectedDepartment('ALL')}>
                Show All Doctors
              </Button>
            }
          />
        </Card>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {doctors.map((doc) => {
            const isAvailable = Boolean(doc.isAvailable);
            const openSlots = Array.isArray(doc.availableSlots) ? doc.availableSlots : [];
            const initials = (doc.doctorName || 'DR')
              .replace(/^Dr\.?\s*/i, '')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0].toUpperCase())
              .join('');

            return (
              <Card key={doc.doctorId}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: isAvailable ? '#F0FDFA' : '#FEE2E2',
                          color: isAvailable ? 'var(--primary-800)' : '#B91C1C',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: '0.95rem',
                          flexShrink: 0,
                        }}
                      >
                        {initials || 'D'}
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          {doc.doctorName}
                        </h3>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {doc.specialization} • {doc.qualification || 'MBBS, MD'}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={isAvailable ? 'ACTIVE' : 'INACTIVE'} />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      padding: '0.65rem 0.85rem',
                      backgroundColor: 'var(--bg-subtle)',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '0.8rem',
                    }}
                  >
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Hours: </span>
                      <strong style={{ color: 'var(--text-main)' }}>
                        {doc.consultationStartTime || '09:00'} – {doc.consultationEndTime || '17:00'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Fee: </span>
                      <strong style={{ color: 'var(--primary-800)' }}>
                        {formatCurrency(doc.consultationFee ?? 0)}
                      </strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Booked Workload:</span>
                    <span className="badge badge-info">
                      {doc.assignedAppointmentsCount ?? 0} booked on {selectedDate}
                    </span>
                  </div>

                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                        marginBottom: '0.5rem',
                      }}
                    >
                      <ClockIcon size={13} />
                      Open Time Slots ({openSlots.length})
                    </div>

                    {!isAvailable ? (
                      <p style={{ margin: 0, fontSize: '0.82rem', color: '#B91C1C' }}>
                        Practitioner marked off-duty. Slot allocation disabled.
                      </p>
                    ) : openSlots.length === 0 ? (
                      <p style={{ margin: 0, fontSize: '0.82rem', color: '#B45309' }}>
                        All consultation slots are booked for this date.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', maxHeight: '140px', overflowY: 'auto' }}>
                        {openSlots.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => handleBookSlot(doc.doctorId, slot)}
                            title={`Book slot at ${slot}`}
                            style={{
                              padding: '0.3rem 0.65rem',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid #CCFBF1',
                              backgroundColor: '#F0FDFA',
                              color: 'var(--primary-800)',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!isAvailable}
                    onClick={() =>
                      navigate(`/receptionist/patient-allocation?doctorId=${doc.doctorId}&date=${selectedDate}`)
                    }
                    style={{ width: '100%' }}
                  >
                    {isAvailable ? 'Allocate Patient to Doctor' : 'Doctor Unavailable'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DoctorAvailabilityPage;
