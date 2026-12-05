import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import receptionistService from '../../services/receptionistService';

export const PatientAllocationPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);

  // Pre-filled URL parameters if navigated from registration or doctor roster
  const initialPatientId = queryParams.get('patientId') || '';
  const initialPatientCode = queryParams.get('patientCode') || '';
  const initialPatientName = queryParams.get('patientName') || '';
  const initialDoctorId = queryParams.get('doctorId') || '';
  const initialDate = queryParams.get('date') || new Date().toISOString().split('T')[0];
  const initialSlot = queryParams.get('slot') || '';

  // Step 1: Patient Selection State
  const [patientSearch, setPatientSearch] = useState('');
  const [patientResults, setPatientResults] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(
    initialPatientId ? { id: initialPatientId, patientCode: initialPatientCode, fullName: initialPatientName } : null
  );
  const [searchingPatients, setSearchingPatients] = useState(false);

  // Step 2 & 3: Department & Doctor Selection
  const [departments] = useState([
    'All Departments',
    'Cardiology',
    'Neurology',
    'Pediatrics',
    'Orthopedics',
    'General Medicine',
    'Dermatology',
    'Oncology',
    'Gynecology',
    'ENT',
  ]);
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [doctorsList, setDoctorsList] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [loadingDoctors, setLoadingDoctors] = useState(false);

  // Step 4 & 5: Date, Slots, and Walk-in options
  const [appointmentDate, setAppointmentDate] = useState(initialDate);
  const [selectedSlot, setSelectedSlot] = useState(initialSlot);
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [isWalkIn, setIsWalkIn] = useState(false);

  // Booking process state
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);

  // Search patients on typing
  useEffect(() => {
    if (patientSearch.trim().length >= 2) {
      const timer = setTimeout(async () => {
        setSearchingPatients(true);
        try {
          const results = await receptionistService.searchPatients(patientSearch.trim());
          setPatientResults(results);
        } catch (err) {
          console.error('Patient search error:', err);
        } finally {
          setSearchingPatients(false);
        }
      }, 400);
      return () => clearTimeout(timer);
    } else {
      setPatientResults([]);
    }
  }, [patientSearch]);

  // Load doctors and slots when department or date changes
  const fetchDoctorsAndSlots = async () => {
    setLoadingDoctors(true);
    try {
      const deptFilter = selectedDept === 'All Departments' ? '' : selectedDept;
      const data = await receptionistService.getDoctorAvailability(appointmentDate, deptFilter);
      setDoctorsList(data);

      // If initial doctor ID was provided, pre-select
      if (initialDoctorId && !selectedDoctor) {
        const found = data.find((d) => d.doctorId === initialDoctorId);
        if (found) setSelectedDoctor(found);
      } else if (selectedDoctor) {
        // Refresh currently selected doctor with updated slots
        const refreshed = data.find((d) => d.doctorId === selectedDoctor.doctorId);
        if (refreshed) setSelectedDoctor(refreshed);
      }
    } catch (err) {
      console.error('Failed to load doctors:', err);
    } finally {
      setLoadingDoctors(false);
    }
  };

  useEffect(() => {
    fetchDoctorsAndSlots();
  }, [selectedDept, appointmentDate]);

  const handleConfirmAllocation = async (e) => {
    e.preventDefault();
    setBookingError('');

    if (!selectedPatient) {
      setBookingError('Please search and select a patient first.');
      return;
    }
    if (!selectedDoctor) {
      setBookingError('Please select a consulting doctor.');
      return;
    }
    if (!selectedSlot) {
      setBookingError('Please choose an available consultation time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        patientId: selectedPatient.id,
        doctorId: selectedDoctor.doctorId,
        appointmentDate: appointmentDate,
        timeSlot: selectedSlot,
        reasonForVisit: reasonForVisit.trim() || 'General OPD Consultation',
        isWalkIn: isWalkIn,
      };

      const result = await receptionistService.allocatePatient(payload);
      setConfirmedAppointment(result);
    } catch (err) {
      console.error('[MediSphere] Allocation failed:', err);
      setBookingError(err.response?.data?.message || err.message || 'Double-booking or slot reservation error.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAllocation = () => {
    setConfirmedAppointment(null);
    setSelectedPatient(null);
    setSelectedDoctor(null);
    setSelectedSlot('');
    setReasonForVisit('');
    setIsWalkIn(false);
    setBookingError('');
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Header */}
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
            <span style={{ color: 'var(--primary-600)', fontSize: '0.85rem', fontWeight: 600 }}>Allocation Wizard</span>
          </div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, margin: 0 }}>Patient Allocation & Scheduling</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', fontSize: '0.925rem' }}>
            Select patients, match clinical departments, verify practitioner slot availability, and assign OPD appointments.
          </p>
        </div>

        <Button variant="outline" onClick={() => navigate('/receptionist/queue')}>
          View OPD Queue →
        </Button>
      </div>

      {/* Confirmation Success Screen */}
      {confirmedAppointment && (
        <Card style={{ border: '2px solid var(--primary-500)', backgroundColor: '#f0fdfa' }}>
          <div style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: '#ccfbf1',
              color: 'var(--primary-700)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary-700)', margin: '0 0 0.5rem' }}>
              Appointment Successfully Confirmed!
            </h2>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 1.5rem' }}>
              Server-side double booking checks passed. The consultation appointment has been generated and logged.
            </p>

            <div style={{
              display: 'inline-block',
              backgroundColor: 'var(--bg-surface)',
              border: '2px dashed var(--primary-500)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem 2.5rem',
              marginBottom: '1.5rem',
              textAlign: 'left'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '2rem', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>APPOINTMENT #</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--primary-700)', fontFamily: 'monospace' }}>
                    {confirmedAppointment.appointmentNumber}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>STATUS</div>
                  <span style={{
                    display: 'inline-block',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '9999px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    backgroundColor: confirmedAppointment.status === 'WAITING' ? '#fef3c7' : '#e0f2fe',
                    color: confirmedAppointment.status === 'WAITING' ? '#92400e' : '#0369a1'
                  }}>
                    {confirmedAppointment.status}
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.875rem' }}>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Patient: </span>
                  <strong>{confirmedAppointment.patientName}</strong> ({confirmedAppointment.patientCode})
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Doctor: </span>
                  <strong>{confirmedAppointment.doctorName}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Date: </span>
                  <strong>{appointmentDate}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Time Slot: </span>
                  <strong>{selectedSlot}</strong>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <Button variant="primary" onClick={() => navigate('/receptionist/queue')}>
                View Live Patient Queue →
              </Button>
              <Button variant="secondary" onClick={handleResetAllocation}>
                + Allocate Another Patient
              </Button>
              <Button variant="outline" onClick={() => navigate('/receptionist/appointments')}>
                Appointment Registry
              </Button>
            </div>
          </div>
        </Card>
      )}

      {!confirmedAppointment && (
        <form onSubmit={handleConfirmAllocation}>
          {bookingError && (
            <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <div>{bookingError}</div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Step 1: Select Patient */}
            <Card title="Step 1: Select or Register Patient">
              {selectedPatient ? (
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: '#f0fdfa',
                  border: '1px solid #ccfbf1',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem 1.25rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--primary-100)',
                      color: 'var(--primary-700)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800
                    }}>
                      ✓
                    </div>
                    <div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)' }}>
                        {selectedPatient.fullName}
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        Patient ID: <strong>{selectedPatient.patientCode}</strong> {selectedPatient.phoneNumber && `• Phone: ${selectedPatient.phoneNumber}`}
                      </div>
                    </div>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => setSelectedPatient(null)}>
                    Change Patient
                  </Button>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <div style={{ flex: 1, position: 'relative' }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Search patient by Name, Patient ID (PAT-...), Phone, or Email..."
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                      />
                      {searchingPatients && (
                        <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)' }}>
                          <span className="btn-spinner" style={{ borderColor: 'var(--primary-500) transparent var(--primary-500) transparent' }} />
                        </div>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate('/receptionist/patient-registration')}
                    >
                      + Register New Patient
                    </Button>
                  </div>

                  {patientResults.length > 0 && (
                    <div style={{
                      maxHeight: '220px',
                      overflowY: 'auto',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-surface)'
                    }}>
                      {patientResults.map((pt) => (
                        <div
                          key={pt.id}
                          onClick={() => {
                            setSelectedPatient(pt);
                            setPatientResults([]);
                            setPatientSearch('');
                          }}
                          style={{
                            padding: '0.75rem 1rem',
                            borderBottom: '1px solid var(--border-color)',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            transition: 'var(--transition)'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--primary-50)')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                        >
                          <div>
                            <strong>{pt.fullName}</strong> ({pt.patientCode})
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              {pt.gender} • DOB: {pt.dateOfBirth} • {pt.phoneNumber}
                            </div>
                          </div>
                          <span style={{ fontSize: '0.8rem', color: 'var(--primary-600)', fontWeight: 600 }}>
                            Select Patient →
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Type at least 2 characters to search existing registered patients.
                  </span>
                </div>
              )}
            </Card>

            {/* Step 2 & 3: Department and Doctor Selection */}
            <Card title="Step 2: Select Department & Suitable Doctor">
              <div style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">Clinical Department</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {departments.map((dept) => {
                    const isSelected = selectedDept === dept;
                    return (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => setSelectedDept(dept)}
                        style={{
                          padding: '0.4rem 0.85rem',
                          borderRadius: '9999px',
                          border: isSelected ? '1px solid var(--primary-600)' : '1px solid var(--border-color)',
                          backgroundColor: isSelected ? 'var(--primary-600)' : 'var(--bg-surface)',
                          color: isSelected ? '#ffffff' : 'var(--text-main)',
                          fontSize: '0.825rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'var(--transition)'
                        }}
                      >
                        {dept}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Doctors Roster */}
              <div>
                <label className="form-label">Available Doctors ({doctorsList.length})</label>
                {loadingDoctors ? (
                  <div style={{ padding: '2rem', textAlign: 'center' }}>
                    <LoadingSpinner />
                  </div>
                ) : doctorsList.length === 0 ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No doctors available in this department. Please choose another department.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
                    {doctorsList.map((doc) => {
                      const isSelected = selectedDoctor?.doctorId === doc.doctorId;
                      const isAvailable = Boolean(doc.isAvailable);

                      return (
                        <div
                          key={doc.doctorId}
                          onClick={() => {
                            if (isAvailable) setSelectedDoctor(doc);
                          }}
                          style={{
                            padding: '1rem',
                            borderRadius: 'var(--radius-md)',
                            border: isSelected ? '2px solid var(--primary-600)' : '1px solid var(--border-color)',
                            backgroundColor: isSelected ? 'var(--primary-50)' : isAvailable ? 'var(--bg-surface)' : '#f8fafc',
                            cursor: isAvailable ? 'pointer' : 'not-allowed',
                            opacity: isAvailable ? 1 : 0.6,
                            transition: 'var(--transition)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: isSelected ? 'var(--primary-700)' : 'var(--text-main)' }}>
                                {doc.doctorName}
                              </div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                {doc.specialization} • {doc.qualification || 'MBBS'}
                              </div>
                            </div>
                            <span style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '0.15rem 0.45rem',
                              borderRadius: '9999px',
                              backgroundColor: isAvailable ? '#dcfce7' : '#fee2e2',
                              color: isAvailable ? '#166534' : '#991b1b'
                            }}>
                              {isAvailable ? 'Available' : 'Unavailable'}
                            </span>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            <span>Fee: <strong>₹{doc.consultationFee ?? 0}</strong></span>
                            <span>{doc.assignedAppointmentsCount} booked today</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>

            {/* Step 3: Date & Time Slot */}
            {selectedDoctor && (
              <Card title="Step 3: Select Consultation Date & Time Slot">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="allocDate">Consultation Date</label>
                    <input
                      id="allocDate"
                      type="date"
                      className="form-input"
                      min={new Date().toISOString().split('T')[0]}
                      value={appointmentDate}
                      onChange={(e) => setAppointmentDate(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="reason">Reason for Visit</label>
                    <input
                      id="reason"
                      type="text"
                      className="form-input"
                      placeholder="e.g. Chest discomfort, Follow-up consultation"
                      value={reasonForVisit}
                      onChange={(e) => setReasonForVisit(e.target.value)}
                    />
                  </div>
                </div>

                {/* Available Slots */}
                <div>
                  <label className="form-label">
                    Available Time Slots for {selectedDoctor.doctorName} ({selectedDoctor.availableSlots ? selectedDoctor.availableSlots.length : 0} open)
                  </label>

                  {!selectedDoctor.availableSlots || selectedDoctor.availableSlots.length === 0 ? (
                    <div style={{ padding: '1rem', color: 'var(--warning)', fontStyle: 'italic', fontSize: '0.9rem' }}>
                      ⚠️ No open consultation slots for this date. Please select another date.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {selectedDoctor.availableSlots.map((slot) => {
                        const isChosen = selectedSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            style={{
                              padding: '0.5rem 0.85rem',
                              borderRadius: 'var(--radius-sm)',
                              border: isChosen ? '2px solid var(--primary-600)' : '1px solid var(--border-color)',
                              backgroundColor: isChosen ? 'var(--primary-600)' : 'var(--bg-surface)',
                              color: isChosen ? '#ffffff' : 'var(--primary-700)',
                              fontSize: '0.85rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              transition: 'var(--transition)'
                            }}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Walk-in Dispatch Checkbox */}
                <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={isWalkIn}
                      onChange={(e) => setIsWalkIn(e.target.checked)}
                      style={{ width: '18px', height: '18px' }}
                    />
                    <span>Patient is Present at Front Desk (Immediate Walk-In — Auto Check-in to Waiting Lobby)</span>
                  </label>
                </div>
              </Card>
            )}

            {/* Summary & Submission */}
            {selectedPatient && selectedDoctor && selectedSlot && (
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.5rem',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-sm)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem'
              }}>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Allocation Summary
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.25rem' }}>
                    {selectedPatient.fullName} ➔ {selectedDoctor.doctorName}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {appointmentDate} at <strong>{selectedSlot}</strong> • {selectedDoctor.specialization} • Fee: ₹{selectedDoctor.consultationFee ?? 0}
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={submitting}
                  style={{ padding: '0.875rem 2.25rem', fontWeight: 800, fontSize: '1rem' }}
                >
                  {submitting ? 'Validating & Booking...' : 'Confirm Appointment & Assign Slot →'}
                </Button>
              </div>
            )}
          </div>
        </form>
      )}
    </div>
  );
};

export default PatientAllocationPage;
