import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import receptionistService from '../../services/receptionistService';

export const DoctorAvailabilityPage = () => {
  const navigate = useNavigate();

  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const departments = [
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

  const fetchAvailability = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await receptionistService.getDoctorAvailability(selectedDate, selectedDepartment);
      setDoctors(data);
    } catch (err) {
      console.error('[MediSphere] Failed to load doctor availability:', err);
      setError(err.response?.data?.message || err.message || 'Unable to fetch doctor availability.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAvailability();
  }, [selectedDate, selectedDepartment]);

  const handleBookSlot = (doctorId, slot) => {
    navigate(`/receptionist/patient-allocation?doctorId=${doctorId}&date=${selectedDate}&slot=${encodeURIComponent(slot)}`);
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
            <span style={{ color: 'var(--primary-600)', fontSize: '0.85rem', fontWeight: 600 }}>Doctor Availability</span>
          </div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, margin: 0 }}>Doctor Rosters & Availability</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', fontSize: '0.925rem' }}>
            Inspect on-duty medical practitioners, consultation hours, appointment workloads, and live booking slots.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => navigate('/receptionist/patient-allocation')}
          style={{ padding: '0.625rem 1.25rem', fontWeight: 600 }}
        >
          Allocate Patient to Doctor →
        </Button>
      </div>

      {/* RBAC Notice */}
      <div style={{
        backgroundColor: '#f8fafc',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-md)',
        padding: '0.75rem 1.25rem',
        fontSize: '0.85rem',
        color: 'var(--text-secondary)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem'
      }}>
        <span style={{ fontSize: '1.1rem' }}>ℹ️</span>
        <div>
          <strong>Role Notice:</strong> Receptionists can view availability and allocate patient appointments. Creating, modifying profiles, deactivating, or deleting doctors is restricted exclusively to Hospital Administrators.
        </div>
      </div>

      {/* Filter Controls Bar */}
      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'flex-end' }}>
          <div style={{ minWidth: '220px' }}>
            <label className="form-label" htmlFor="availabilityDate">Select Date</label>
            <input
              id="availabilityDate"
              type="date"
              className="form-input"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          <div style={{ minWidth: '240px' }}>
            <label className="form-label" htmlFor="availabilityDept">Department / Specialization</label>
            <select
              id="availabilityDept"
              className="form-input"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept === 'ALL' ? 'All Departments' : dept}
                </option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={fetchAvailability}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            <span>Refresh Roster</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setSelectedDate(new Date().toISOString().split('T')[0]);
              setSelectedDepartment('ALL');
            }}
          >
            Today's Schedule
          </Button>
        </div>
      </Card>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-error">
          <div>{error}</div>
        </div>
      )}

      {/* Doctors Grid */}
      {loading ? (
        <div style={{ padding: '4rem', textAlign: 'center', backgroundColor: 'var(--bg-surface)', borderRadius: 'var(--radius-lg)' }}>
          <LoadingSpinner />
          <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>
            Retrieving doctor availability schedules and slot bookings...
          </p>
        </div>
      ) : doctors.length === 0 ? (
        <div style={{
          padding: '3rem 1.5rem',
          textAlign: 'center',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          border: '1px dashed var(--border-color)'
        }}>
          <p style={{ fontWeight: 600, color: 'var(--text-secondary)', margin: 0 }}>
            No Doctors found for selected department and date.
          </p>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.25rem 0 1rem' }}>
            Try selecting "All Departments" or check another consultation date.
          </p>
          <Button variant="outline" size="sm" onClick={() => setSelectedDepartment('ALL')}>
            Show All Doctors
          </Button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
          {doctors.map((doc) => {
            const isAvailable = Boolean(doc.isAvailable);
            return (
              <div
                key={doc.doctorId}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.5rem',
                  border: isAvailable ? '1px solid var(--border-color)' : '1px solid #fca5a5',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.25rem'
                }}
              >
                {/* Doctor Card Top */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        backgroundColor: isAvailable ? 'var(--primary-100)' : '#fee2e2',
                        color: isAvailable ? 'var(--primary-700)' : '#dc2626',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '1.1rem'
                      }}>
                        {doc.doctorName ? doc.doctorName.replace('Dr. ', '').charAt(0) : 'D'}
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>{doc.doctorName}</h3>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {doc.specialization} • {doc.qualification || 'MD, MBBS'}
                        </div>
                      </div>
                    </div>

                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.25rem 0.65rem',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      backgroundColor: isAvailable ? '#dcfce7' : '#fee2e2',
                      color: isAvailable ? '#166534' : '#991b1b'
                    }}>
                      <span style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: isAvailable ? '#16a34a' : '#dc2626'
                      }} />
                      {isAvailable ? 'Available On-Duty' : 'On Leave / Unavailable'}
                    </span>
                  </div>

                  {/* Consultation Timings & Fee */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0.625rem 0.875rem',
                    backgroundColor: 'var(--bg-page)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.8rem',
                    marginBottom: '1rem'
                  }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Hours: </span>
                      <strong>{doc.consultationStartTime} – {doc.consultationEndTime}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Consultation: </span>
                      <strong style={{ color: 'var(--primary-700)' }}>₹{doc.consultationFee ?? 0}</strong>
                    </div>
                  </div>

                  {/* Assigned Appointments Workload */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      Assigned Consultations:
                    </span>
                    <span style={{
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      padding: '0.15rem 0.5rem',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: doc.assignedAppointmentsCount > 5 ? '#fef3c7' : '#e0f2fe',
                      color: doc.assignedAppointmentsCount > 5 ? '#92400e' : '#0369a1'
                    }}>
                      {doc.assignedAppointmentsCount} booked on this date
                    </span>
                  </div>

                  {/* Available Slots Section */}
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                      Open Time Slots ({doc.availableSlots ? doc.availableSlots.length : 0} Available)
                    </div>

                    {!isAvailable ? (
                      <div style={{ fontSize: '0.85rem', color: '#dc2626', fontStyle: 'italic' }}>
                        Doctor is currently marked off-duty. No appointment slots can be allocated.
                      </div>
                    ) : (!doc.availableSlots || doc.availableSlots.length === 0) ? (
                      <div style={{ fontSize: '0.85rem', color: 'var(--warning)', fontStyle: 'italic' }}>
                        All consultation slots are fully booked for this date.
                      </div>
                    ) : (
                      <div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', maxHeight: '130px', overflowY: 'auto', paddingRight: '4px' }}>
                          {['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM'].map((slot) => {
                            const isOpen = doc.availableSlots && doc.availableSlots.includes(slot);
                            return isOpen ? (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => handleBookSlot(doc.doctorId, slot)}
                                style={{
                                  padding: '0.25rem 0.55rem',
                                  borderRadius: 'var(--radius-sm)',
                                  border: '1px solid #ccfbf1',
                                  backgroundColor: '#f0fdfa',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  color: '#0f766e',
                                  cursor: 'pointer',
                                  transition: 'var(--transition)'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.backgroundColor = '#0d9488';
                                  e.currentTarget.style.color = '#ffffff';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.backgroundColor = '#f0fdfa';
                                  e.currentTarget.style.color = '#0f766e';
                                }}
                                title={`Open slot — Click to book ${slot}`}
                              >
                                {slot}
                              </button>
                            ) : (
                              <span
                                key={slot}
                                style={{
                                  padding: '0.25rem 0.5rem',
                                  borderRadius: 'var(--radius-sm)',
                                  border: '1px solid #e2e8f0',
                                  backgroundColor: '#f1f5f9',
                                  fontSize: '0.72rem',
                                  fontWeight: 500,
                                  color: '#94a3b8',
                                  textDecoration: 'line-through',
                                  cursor: 'not-allowed',
                                }}
                                title={`Unavailable / Booked at ${slot}`}
                              >
                                {slot}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Bottom Action */}
                <div>
                  <Button
                    variant="primary"
                    disabled={!isAvailable}
                    onClick={() => navigate(`/receptionist/patient-allocation?doctorId=${doc.doctorId}&date=${selectedDate}`)}
                    style={{ width: '100%', padding: '0.625rem' }}
                  >
                    {isAvailable ? 'Allocate Patient to Doctor' : 'Doctor Unavailable'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DoctorAvailabilityPage;
