import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import patientService from '../../services/patientService';

export const BookAppointmentPage = () => {
  const [searchParams] = useSearchParams();
  const preselectedDoctorId = searchParams.get('doctorId');

  // Step state (1: Select Doctor & Spec, 2: Select Date & Slot, 3: Reason & Review, 4: Confirmed)
  const [step, setStep] = useState(1);

  // Doctors & Filters
  const [specializations, setSpecializations] = useState([]);
  const [selectedSpecialization, setSelectedSpecialization] = useState('ALL');
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  // Date & Slot
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [slotError, setSlotError] = useState(null);

  // Booking Form & Submission
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [preselectionNotice, setPreselectionNotice] = useState(null);

  const formatFee = (fee) => {
    if (fee === null || fee === undefined || Number.isNaN(Number(fee))) {
      return 'Not specified';
    }
    return `$${Number(fee).toFixed(2)}`;
  };

  // 1. Fetch Doctors
  const fetchDoctors = useCallback(async () => {
    setLoadingDoctors(true);
    try {
      const data = await patientService.getDoctors(selectedSpecialization);
      setDoctors(data || []);

      // Extract distinct specializations for the filter buttons
      if (specializations.length === 0 && data && data.length > 0) {
        const specs = Array.from(new Set(data.map((d) => d.specialization).filter(Boolean)));
        setSpecializations(specs);
      }
    } catch (err) {
      console.error('Failed to load doctor directory:', err);
    } finally {
      setLoadingDoctors(false);
    }
  }, [selectedSpecialization, specializations.length]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  // Pre-select doctor when launched from Doctor Directory with ?doctorId=...
  useEffect(() => {
    if (preselectedDoctorId && !selectedDoctor && !loadingDoctors && doctors.length > 0) {
      const match = doctors.find((d) => String(d.id) === String(preselectedDoctorId));
      if (match && match.isAvailable) {
        setPreselectionNotice(null);
        setSelectedDoctor(match);
        setStep(2);
      } else if (match && !match.isAvailable) {
        setPreselectionNotice(`${match.fullName} is currently on leave or unavailable for online booking. Please select another available doctor below.`);
      } else {
        setPreselectionNotice('The selected physician was not found in the active directory. Please choose a doctor below.');
      }
    }
  }, [preselectedDoctorId, doctors, selectedDoctor, loadingDoctors]);

  // 2. Fetch Slots whenever Doctor or Date changes
  const fetchSlots = useCallback(async () => {
    if (!selectedDoctor || !selectedDate) return;
    setLoadingSlots(true);
    setSlotError(null);
    setSelectedSlot('');
    try {
      const slotData = await patientService.getDoctorSlots(selectedDoctor.id, selectedDate);
      if (slotData && slotData.availableSlots) {
        setSlots(slotData.availableSlots);
        if (slotData.availableSlots.length === 0) {
          setSlotError('No consultation slots remaining for this date. Please choose another date.');
        }
      } else {
        setSlots([]);
        setSlotError('Doctor is not available on this date.');
      }
    } catch (err) {
      console.error('Failed to load slots:', err);
      setSlotError('Unable to load available slots. Please try another date.');
    } finally {
      setLoadingSlots(false);
    }
  }, [selectedDoctor, selectedDate]);

  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      fetchSlots();
    }
  }, [selectedDoctor, selectedDate, fetchSlots]);

  // Step Navigation
  const handleSelectDoctor = (doctor) => {
    setSelectedDoctor(doctor);
    setStep(2);
  };

  const handleSelectSlot = (slot) => {
    setSelectedSlot(slot);
  };

  const handleProceedToReview = () => {
    if (!selectedSlot) {
      alert('Please select an available consultation time slot.');
      return;
    }
    setBookingError(null);
    setStep(3);
  };

  // Final Confirmation & Submission
  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedDoctor || !selectedDate || !selectedSlot) {
      setBookingError('Please complete all booking steps.');
      return;
    }

    setSubmitting(true);
    setBookingError(null);

    try {
      const payload = {
        doctorId: selectedDoctor.id,
        appointmentDate: selectedDate,
        appointmentTime: selectedSlot,
        reasonForVisit: reasonForVisit.trim() || 'General Consultation',
      };

      const result = await patientService.bookAppointment(payload);
      setConfirmedBooking(result);
      setStep(4);
    } catch (err) {
      console.error('Booking failed:', err);
      const msg = err.response?.data?.message || err.message || 'Booking conflict encountered. Please try another slot.';
      setBookingError(msg);
      // If conflict, refresh slots
      fetchSlots();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#0d9488',
              backgroundColor: 'rgba(13, 148, 136, 0.1)',
              padding: '0.2rem 0.55rem',
              borderRadius: '4px',
            }}
          >
            Clinical Scheduling
          </span>
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
          Book a Clinical Consultation
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '0.25rem' }}>
          Discover attending physicians, select open time slots, and schedule your hospital visit.
        </p>
      </div>

      {/* Booking Stepper Bar */}
      <div
        style={{
          display: 'flex',
          backgroundColor: '#ffffff',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          padding: '0.75rem 1rem',
          marginBottom: '1.75rem',
          boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
          overflowX: 'auto',
        }}
      >
        {[
          { num: 1, label: '1. Select Doctor' },
          { num: 2, label: '2. Select Slot' },
          { num: 3, label: '3. Reason & Review' },
          { num: 4, label: '4. Confirmed' },
        ].map((item) => {
          const isActive = step === item.num;
          const isDone = step > item.num;
          return (
            <div
              key={item.num}
              style={{
                flex: 1,
                minWidth: '150px',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                color: isActive ? '#0d9488' : isDone ? '#0f172a' : '#94a3b8',
                fontWeight: isActive ? 700 : isDone ? 600 : 500,
                fontSize: '0.85rem',
              }}
            >
              <div
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  backgroundColor: isActive ? '#0d9488' : isDone ? '#0f172a' : '#e2e8f0',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                {isDone ? '✓' : item.num}
              </div>
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>

      {/* STEP 1: Select Specialization & Doctor */}
      {step === 1 && (
        <div>
          {preselectionNotice && (
            <div
              role="status"
              style={{
                backgroundColor: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '10px',
                padding: '0.85rem 1rem',
                color: '#92400e',
                fontSize: '0.85rem',
                marginBottom: '1.15rem',
              }}
            >
              {preselectionNotice}
            </div>
          )}
          {/* Department Filter Pills */}
          <div style={{ marginBottom: '1.25rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setSelectedSpecialization('ALL')}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '20px',
                fontSize: '0.8rem',
                fontWeight: 600,
                border: '1px solid',
                borderColor: selectedSpecialization === 'ALL' ? '#0d9488' : '#e2e8f0',
                backgroundColor: selectedSpecialization === 'ALL' ? '#0d9488' : '#ffffff',
                color: selectedSpecialization === 'ALL' ? '#ffffff' : '#475569',
                cursor: 'pointer',
              }}
            >
              All Specializations
            </button>
            {specializations.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSelectedSpecialization(spec)}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '20px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  border: '1px solid',
                  borderColor: selectedSpecialization === spec ? '#0d9488' : '#e2e8f0',
                  backgroundColor: selectedSpecialization === spec ? '#0d9488' : '#ffffff',
                  color: selectedSpecialization === spec ? '#ffffff' : '#475569',
                  cursor: 'pointer',
                }}
              >
                {spec}
              </button>
            ))}
          </div>

          {/* Doctors Grid */}
          {loadingDoctors ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748b' }}>
              Loading attending medical doctors...
            </div>
          ) : doctors.length === 0 ? (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                padding: '2.5rem',
                textAlign: 'center',
                color: '#64748b',
              }}
            >
              <p style={{ margin: 0, fontWeight: 600, color: '#334155' }}>No doctors found</p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem' }}>Try clearing the specialization filter.</p>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '1.25rem',
              }}
            >
              {doctors.map((doc) => (
                <div
                  key={doc.id}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    padding: '1.25rem',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(13, 148, 136, 0.12)',
                            color: '#0d9488',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '1.05rem',
                          }}
                        >
                          Dr
                        </div>
                        <div>
                          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>{doc.fullName}</div>
                          <div style={{ fontSize: '0.8rem', color: '#0d9488', fontWeight: 600 }}>{doc.specialization}</div>
                        </div>
                      </div>

                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          backgroundColor: doc.isAvailable ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                          color: doc.isAvailable ? '#059669' : '#dc2626',
                        }}
                      >
                        {doc.isAvailable ? 'Available' : 'On Leave'}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.5rem' }}>
                      <strong>Qualification:</strong> {doc.qualification || 'Not specified'}
                    </div>

                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.75rem' }}>
                      <strong>Consultation Fee:</strong> {formatFee(doc.consultationFee)}
                    </div>

                    {doc.biography && (
                      <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.5, margin: '0 0 1rem' }}>
                        {doc.biography}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!doc.isAvailable}
                    onClick={() => handleSelectDoctor(doc)}
                    style={{
                      width: '100%',
                      padding: '0.6rem',
                      backgroundColor: doc.isAvailable ? '#0d9488' : '#e2e8f0',
                      color: doc.isAvailable ? '#ffffff' : '#94a3b8',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: doc.isAvailable ? 'pointer' : 'not-allowed',
                      boxShadow: doc.isAvailable ? '0 2px 4px rgba(13, 148, 136, 0.25)' : 'none',
                    }}
                  >
                    {doc.isAvailable ? 'Select Doctor & View Slots →' : 'Unavailable'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STEP 2: Select Date & Available Slots */}
      {step === 2 && selectedDoctor && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.75rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}
        >
          {/* Selected Doctor Summary */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: '1.25rem',
              borderBottom: '1px solid #e2e8f0',
              marginBottom: '1.5rem',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Selected Attending Physician</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>{selectedDoctor.fullName}</div>
              <div style={{ fontSize: '0.825rem', color: '#0d9488', fontWeight: 600 }}>{selectedDoctor.specialization} • Fee: {formatFee(selectedDoctor.consultationFee)}</div>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              style={{
                padding: '0.4rem 0.85rem',
                backgroundColor: '#f1f5f9',
                color: '#475569',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ← Change Doctor
            </button>
          </div>

          {/* Date Picker */}
          <div style={{ marginBottom: '1.5rem', maxWidth: '300px' }}>
            <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
              Select Consultation Date
            </label>
            <input
              type="date"
              min={todayStr}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.9rem',
                color: '#0f172a',
                outline: 'none',
              }}
            />
          </div>

          {/* Available Slots */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <label style={{ fontSize: '0.825rem', fontWeight: 700, color: '#334155' }}>
                Available 30-Minute Consultation Slots
              </label>
              <button
                type="button"
                onClick={fetchSlots}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0d9488',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ↻ Refresh Slots
              </button>
            </div>

            {loadingSlots ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                Checking real-time schedule and slot reservations...
              </div>
            ) : slotError ? (
              <div
                style={{
                  padding: '1rem 1.25rem',
                  backgroundColor: '#fffbeb',
                  borderRadius: '8px',
                  border: '1px solid #fde68a',
                  color: '#92400e',
                  fontSize: '0.875rem',
                }}
              >
                {slotError}
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                  gap: '0.75rem',
                  marginBottom: '1.75rem',
                }}
              >
                {slots.map((slot) => {
                  const isSelected = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => handleSelectSlot(slot)}
                      style={{
                        padding: '0.65rem 0.5rem',
                        borderRadius: '8px',
                        border: '1px solid',
                        borderColor: isSelected ? '#0d9488' : '#e2e8f0',
                        backgroundColor: isSelected ? '#0d9488' : '#f8fafc',
                        color: isSelected ? '#ffffff' : '#0f172a',
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action Row */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.25rem' }}>
            <button
              type="button"
              onClick={() => setStep(1)}
              style={{
                padding: '0.6rem 1.25rem',
                backgroundColor: '#f1f5f9',
                color: '#334155',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Back
            </button>
            <button
              type="button"
              disabled={!selectedSlot}
              onClick={handleProceedToReview}
              style={{
                padding: '0.6rem 1.5rem',
                backgroundColor: selectedSlot ? '#0d9488' : '#cbd5e1',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: selectedSlot ? 'pointer' : 'not-allowed',
                boxShadow: selectedSlot ? '0 2px 4px rgba(13, 148, 136, 0.25)' : 'none',
              }}
            >
              Proceed to Review →
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Reason for Visit & Review */}
      {step === 3 && selectedDoctor && (
        <form
          onSubmit={handleConfirmBooking}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.75rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}
        >
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a', margin: '0 0 1rem' }}>
            Review & Confirm Consultation
          </h2>

          {/* Booking Summary Box */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              padding: '1.25rem',
              marginBottom: '1.5rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Attending Doctor</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>{selectedDoctor.fullName}</div>
              <div style={{ fontSize: '0.8rem', color: '#0d9488' }}>{selectedDoctor.specialization}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Consultation Date</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>{selectedDate}</div>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Hospital OPD Schedule</div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Time Slot</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0d9488', marginTop: '0.2rem' }}>{selectedSlot}</div>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>30 Minutes Duration</div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Consultation Fee</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>
                {formatFee(selectedDoctor.consultationFee)}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Payable at Hospital Reception</div>
            </div>
          </div>

          {/* Reason for Visit Input */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
              Reason for Visit / Symptoms Description (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Routine follow-up, persistent cough, consultation on lab report findings..."
              value={reasonForVisit}
              onChange={(e) => setReasonForVisit(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.875rem',
                color: '#0f172a',
                outline: 'none',
                boxSizing: 'border-box',
                fontFamily: 'inherit',
              }}
            />
          </div>

          {bookingError && (
            <div
              style={{
                backgroundColor: '#fff1f2',
                border: '1px solid #fecdd3',
                borderRadius: '8px',
                padding: '0.85rem 1rem',
                color: '#be123c',
                fontSize: '0.875rem',
                marginBottom: '1.25rem',
              }}
            >
              <strong>Booking Error:</strong> {bookingError}
            </div>
          )}

          {/* Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.25rem' }}>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setStep(2)}
              style={{
                padding: '0.6rem 1.25rem',
                backgroundColor: '#f1f5f9',
                color: '#334155',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ← Back to Slots
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '0.6rem 1.75rem',
                backgroundColor: '#0d9488',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: submitting ? 'not-allowed' : 'pointer',
                boxShadow: '0 2px 4px rgba(13, 148, 136, 0.3)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              {submitting ? 'Confirming Appointment...' : 'Confirm Appointment Reservation ✓'}
            </button>
          </div>
        </form>
      )}

      {/* STEP 4: Booking Confirmed */}
      {step === 4 && confirmedBooking && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #a7f3d0',
            padding: '2.5rem',
            textAlign: 'center',
            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.1)',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'rgba(16, 185, 129, 0.15)',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem',
              fontSize: '1.75rem',
              fontWeight: 800,
            }}
          >
            ✓
          </div>

          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
            Appointment Successfully Confirmed!
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.95rem', maxWidth: '520px', margin: '0 auto 1.5rem', lineHeight: 1.5 }}>
            Your consultation has been reserved in MediSphere. The Reception Desk has received your booking and your physician has been notified.
          </p>

          <div
            style={{
              maxWidth: '460px',
              margin: '0 auto 2rem',
              backgroundColor: '#f8fafc',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              padding: '1.25rem',
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.65rem', borderBottom: '1px solid #e2e8f0', marginBottom: '0.65rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Appointment Reference</span>
              <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0d9488', fontFamily: 'monospace' }}>
                #{confirmedBooking.appointmentNumber}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.65rem', borderBottom: '1px solid #e2e8f0', marginBottom: '0.65rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Doctor</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0f172a' }}>
                {confirmedBooking.doctorName || selectedDoctor.fullName}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.65rem', borderBottom: '1px solid #e2e8f0', marginBottom: '0.65rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Scheduled Time</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0f172a' }}>
                {selectedDate} at {selectedSlot}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Status</span>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  backgroundColor: 'rgba(13, 148, 136, 0.1)',
                  color: '#0d9488',
                  padding: '0.15rem 0.5rem',
                  borderRadius: '4px',
                }}
              >
                {confirmedBooking.status || 'SCHEDULED'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link
              to="/patient/appointments"
              style={{
                padding: '0.65rem 1.5rem',
                backgroundColor: '#0d9488',
                color: '#ffffff',
                borderRadius: '8px',
                fontSize: '0.875rem',
                fontWeight: 600,
                textDecoration: 'none',
                boxShadow: '0 2px 4px rgba(13, 148, 136, 0.25)',
              }}
            >
              View My Appointments →
            </Link>
            <Link
              to="/patient/dashboard"
              style={{
                padding: '0.65rem 1.25rem',
                backgroundColor: '#f1f5f9',
                color: '#334155',
                borderRadius: '8px',
                fontSize: '0.875rem',
                fontWeight: 600,
                textDecoration: 'none',
                border: '1px solid #cbd5e1',
              }}
            >
              Return to Overview
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookAppointmentPage;
