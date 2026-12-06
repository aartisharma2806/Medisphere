import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import patientService from '../../services/patientService';
import { formatCurrency, toLocalDateString } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ToastBanner from '../../components/common/ToastBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { CheckCircleIcon, RefreshIcon } from '../../components/common/Icons';

export const BookAppointmentPage = () => {
  const [searchParams] = useSearchParams();
  const preselectedDoctorId = searchParams.get('doctorId');

  const [step, setStep] = useState(1);

  // Doctors & Filters
  const [specializations, setSpecializations] = useState([]);
  const [selectedSpecialization, setSelectedSpecialization] = useState('ALL');
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  // Date & Slot
  const todayStr = toLocalDateString();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [slotError, setSlotError] = useState(null);
  const [slotProceedError, setSlotProceedError] = useState('');

  // Booking Form & Submission
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [preselectionNotice, setPreselectionNotice] = useState(null);

  const fetchDoctors = useCallback(async () => {
    setLoadingDoctors(true);
    setDoctorsError(null);
    try {
      const data = await patientService.getDoctors(selectedSpecialization);
      const list = Array.isArray(data) ? data : [];
      setDoctors(list);

      if (list.length > 0) {
        setSpecializations((prev) => {
          const merged = new Set(prev);
          list.forEach((d) => {
            if (d.specialization) merged.add(d.specialization);
          });
          return Array.from(merged).sort();
        });
      }
    } catch (err) {
      console.error('Failed to load doctor directory:', err);
      setDoctorsError(err.response?.data?.message || 'Unable to load hospital doctor directory. Please retry.');
    } finally {
      setLoadingDoctors(false);
    }
  }, [selectedSpecialization]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  useEffect(() => {
    if (preselectedDoctorId && !selectedDoctor && !loadingDoctors && doctors.length > 0) {
      const match = doctors.find((d) => String(d.id) === String(preselectedDoctorId));
      if (match && match.isAvailable) {
        setPreselectionNotice(null);
        setSelectedDoctor(match);
        setStep(2);
      } else if (match && !match.isAvailable) {
        setPreselectionNotice(`${match.fullName} is currently on leave or unavailable for online booking. Please choose another available physician below.`);
      } else {
        setPreselectionNotice('The selected physician was not found in the active directory. Please choose a doctor below.');
      }
    }
  }, [preselectedDoctorId, doctors, selectedDoctor, loadingDoctors]);

  const fetchSlots = useCallback(async () => {
    if (!selectedDoctor || !selectedDate) return;
    setLoadingSlots(true);
    setSlotError(null);
    setSlotProceedError('');
    setSelectedSlot('');
    try {
      const slotData = await patientService.getDoctorSlots(selectedDoctor.id, selectedDate);
      if (slotData?.availableSlots) {
        setSlots(slotData.availableSlots);
        if (slotData.availableSlots.length === 0) {
          setSlotError('No consultation slots remaining for this date. Please select another date.');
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

  const handleSelectDoctor = (doctor) => {
    setSelectedDoctor(doctor);
    setSlotProceedError('');
    setStep(2);
  };

  const handleProceedToReview = () => {
    if (!selectedSlot) {
      setSlotProceedError('Please select an available consultation time slot before continuing.');
      return;
    }
    setSlotProceedError('');
    setBookingError(null);
    setStep(3);
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedDoctor || !selectedDate || !selectedSlot) {
      setBookingError('Please complete all booking steps before confirming.');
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
      const msg = err.response?.data?.message || err.message || 'Booking conflict encountered. Please select another slot.';
      setBookingError(msg);
      fetchSlots();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
      <PageHeader
        eyebrow="Clinical Scheduling"
        title="Book a Clinical Consultation"
        subtitle="Discover attending physicians, select open 30-minute time slots, and reserve your hospital visit."
      />

      {/* Stepper Bar */}
      <Card style={{ padding: '0.85rem 1.15rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', alignItems: 'center' }}>
          {[
            { num: 1, label: 'Select Doctor' },
            { num: 2, label: 'Select Date & Slot' },
            { num: 3, label: 'Reason & Review' },
            { num: 4, label: 'Confirmed' },
          ].map((item) => {
            const isActive = step === item.num;
            const isDone = step > item.num;
            return (
              <div
                key={item.num}
                style={{
                  flex: '1 1 150px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  color: isActive ? 'var(--primary-700)' : isDone ? 'var(--navy-900)' : 'var(--text-muted)',
                  fontWeight: isActive ? 700 : 600,
                  fontSize: '0.86rem',
                  whiteSpace: 'nowrap',
                }}
              >
                <span
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    backgroundColor: isActive ? 'var(--primary-600)' : isDone ? 'var(--navy-900)' : 'var(--bg-subtle)',
                    color: isActive || isDone ? '#FFFFFF' : 'var(--text-secondary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {isDone ? '✓' : item.num}
                </span>
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* STEP 1 */}
      {step === 1 && (
        <div>
          <ToastBanner type="warning" message={preselectionNotice} onDismiss={() => setPreselectionNotice(null)} />

          <div style={{ marginBottom: '1.25rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button
              variant={selectedSpecialization === 'ALL' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setSelectedSpecialization('ALL')}
            >
              All Specializations
            </Button>
            {specializations.map((spec) => (
              <Button
                key={spec}
                variant={selectedSpecialization === spec ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setSelectedSpecialization(spec)}
              >
                {spec}
              </Button>
            ))}
          </div>

          {loadingDoctors ? (
            <LoadingSpinner message="Loading attending physicians..." />
          ) : doctorsError ? (
            <ErrorState message={doctorsError} onRetry={fetchDoctors} />
          ) : doctors.length === 0 ? (
            <EmptyState
              title="No physicians found"
              description="No doctors matched the selected specialization."
              action={
                <Button variant="outline" size="sm" onClick={() => setSelectedSpecialization('ALL')}>
                  Show All Specializations
                </Button>
              }
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '1.15rem' }}>
              {doctors.map((doc) => (
                <Card key={doc.id} interactive style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.85rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--primary-50)',
                            color: 'var(--primary-700)',
                            border: '1px solid var(--primary-200)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            flexShrink: 0,
                          }}
                        >
                          Dr
                        </div>
                        <div>
                          <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--navy-900)' }}>{doc.fullName}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--primary-700)', fontWeight: 600 }}>
                            {doc.specialization || 'General Medicine'}
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={doc.isAvailable ? 'AVAILABLE' : 'CANCELLED'} label={doc.isAvailable ? 'Available' : 'On Leave'} />
                    </div>

                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                      <strong>Qualification:</strong> {doc.qualification || 'Medical Specialist'}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                      <strong>Consultation Fee:</strong>{' '}
                      {doc.consultationFee !== null && doc.consultationFee !== undefined
                        ? formatCurrency(doc.consultationFee)
                        : 'Confirmed at desk'}
                    </div>
                    {doc.biography && (
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '1rem' }}>
                        {doc.biography}
                      </p>
                    )}
                  </div>

                  <Button
                    variant={doc.isAvailable ? 'primary' : 'secondary'}
                    disabled={!doc.isAvailable}
                    onClick={() => handleSelectDoctor(doc)}
                    style={{ width: '100%' }}
                  >
                    {doc.isAvailable ? 'Select Doctor & View Slots →' : 'Currently Unavailable'}
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && selectedDoctor && (
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)', marginBottom: '1.25rem' }}>
            <div>
              <span className="ms-eyebrow">Selected Physician</span>
              <h2 style={{ fontSize: '1.25rem', margin: 0 }}>{selectedDoctor.fullName}</h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem', color: 'var(--primary-700)', fontWeight: 600 }}>
                {selectedDoctor.specialization} •{' '}
                {selectedDoctor.consultationFee !== null && selectedDoctor.consultationFee !== undefined
                  ? formatCurrency(selectedDoctor.consultationFee)
                  : 'Standard OPD Fee'}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setStep(1)}>
              ← Change Doctor
            </Button>
          </div>

          <div className="ms-form-grid-2" style={{ alignItems: 'end', marginBottom: '1.25rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="book-appt-date">Consultation Date</label>
              <input
                id="book-appt-date"
                type="date"
                min={todayStr}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="form-input"
              />
            </div>
            <div>
              <Button variant="secondary" size="sm" onClick={fetchSlots} disabled={loadingSlots}>
                <RefreshIcon size={15} />
                Refresh Slots
              </Button>
            </div>
          </div>

          <ToastBanner type="error" message={slotProceedError} onDismiss={() => setSlotProceedError('')} />

          <div>
            <div className="form-label" style={{ marginBottom: '0.6rem' }}>Available 30-Minute Slots</div>
            {loadingSlots ? (
              <LoadingSpinner message="Checking doctor's real-time slot schedule..." />
            ) : slotError ? (
              <div className="alert alert-warning">{slotError}</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(115px, 1fr))', gap: '0.6rem' }}>
                {slots.map((slot) => {
                  const active = selectedSlot === slot;
                  return (
                    <Button
                      key={slot}
                      type="button"
                      variant={active ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setSelectedSlot(slot);
                        setSlotProceedError('');
                      }}
                    >
                      {slot}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card-footer">
            <Button variant="outline" onClick={() => setStep(1)}>← Back</Button>
            <Button variant="primary" onClick={handleProceedToReview}>
              Continue to Review →
            </Button>
          </div>
        </Card>
      )}

      {/* STEP 3 */}
      {step === 3 && selectedDoctor && (
        <Card title="Review Appointment & Reason for Visit" subtitle="Verify your visit summary before confirming reservation">
          <form onSubmit={handleConfirmBooking}>
            <div
              style={{
                backgroundColor: 'var(--bg-page)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                padding: '1rem 1.15rem',
                marginBottom: '1.25rem',
              }}
            >
              <div className="ms-form-grid-2">
                <div>
                  <div className="form-label">Physician</div>
                  <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{selectedDoctor.fullName}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--primary-700)' }}>{selectedDoctor.specialization}</div>
                </div>
                <div>
                  <div className="form-label">Date & Time</div>
                  <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{selectedDate} at {selectedSlot}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Fee:{' '}
                    {selectedDoctor.consultationFee !== null && selectedDoctor.consultationFee !== undefined
                      ? `${formatCurrency(selectedDoctor.consultationFee)} (Payable at Reception)`
                      : 'Payable at Hospital Reception'}
                  </div>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="booking-reason">Reason for Visit / Chief Complaint (Optional)</label>
              <textarea
                id="booking-reason"
                rows={3}
                className="form-textarea"
                placeholder="Briefly describe symptoms, follow-up need, or health concerns..."
                value={reasonForVisit}
                onChange={(e) => setReasonForVisit(e.target.value)}
              />
            </div>

            <ToastBanner type="error" message={bookingError} onDismiss={() => setBookingError(null)} />

            <div className="card-footer">
              <Button variant="outline" disabled={submitting} onClick={() => setStep(2)}>
                ← Back to Slots
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                {submitting ? 'Confirming Appointment...' : 'Confirm Appointment Reservation'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* STEP 4 */}
      {step === 4 && confirmedBooking && (
        <Card style={{ textAlign: 'center', padding: '2rem 1.5rem', borderColor: 'var(--success-border)' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: 'var(--success-bg)',
              color: 'var(--success)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
            }}
          >
            <CheckCircleIcon size={28} />
          </div>

          <h2 style={{ fontSize: '1.45rem', marginBottom: '0.4rem' }}>Appointment Successfully Confirmed</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '500px', margin: '0 auto 1.5rem' }}>
            Your consultation has been reserved in MediSphere and your physician schedule has been updated.
          </p>

          <div
            style={{
              maxWidth: '460px',
              margin: '0 auto 1.75rem',
              backgroundColor: 'var(--bg-page)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              padding: '1.15rem',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Reference</span>
              <span style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--primary-700)' }}>
                #{confirmedBooking.appointmentNumber}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Doctor</span>
              <span style={{ fontWeight: 600, color: 'var(--navy-900)' }}>
                {confirmedBooking.doctorName || selectedDoctor.fullName}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Scheduled Time</span>
              <span style={{ fontWeight: 600, color: 'var(--navy-900)' }}>{selectedDate} at {selectedSlot}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Status</span>
              <StatusBadge status={confirmedBooking.status || 'SCHEDULED'} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/patient/appointments" className="btn btn-primary">
              View My Appointments →
            </Link>
            <Link to="/patient/dashboard" className="btn btn-outline">
              Return to Overview
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
};

export default BookAppointmentPage;
