import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import { CheckCircleIcon, ClockIcon, SearchIcon, UsersIcon } from '../../components/common/Icons';
import { toLocalDateString, formatCurrency, formatDate } from '../../utils/formatters';

const DEPARTMENTS = [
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
];

export const PatientAllocationPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);

  const initialPatientId = queryParams.get('patientId') || '';
  const initialPatientCode = queryParams.get('patientCode') || '';
  const initialPatientName = queryParams.get('patientName') || '';
  const initialDoctorId = queryParams.get('doctorId') || '';
  const initialDate = queryParams.get('date') || toLocalDateString();
  const initialSlot = queryParams.get('slot') || '';

  const [patientSearch, setPatientSearch] = useState('');
  const [patientResults, setPatientResults] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(
    initialPatientId
      ? { id: initialPatientId, patientCode: initialPatientCode, fullName: initialPatientName }
      : null
  );
  const [searchingPatients, setSearchingPatients] = useState(false);

  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [doctorsList, setDoctorsList] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [loadingDoctors, setLoadingDoctors] = useState(false);

  const [appointmentDate, setAppointmentDate] = useState(initialDate);
  const [selectedSlot, setSelectedSlot] = useState(initialSlot);
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [isWalkIn, setIsWalkIn] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);

  useEffect(() => {
    if (patientSearch.trim().length >= 2) {
      const timer = setTimeout(async () => {
        setSearchingPatients(true);
        try {
          const results = await receptionistService.searchPatients(patientSearch.trim());
          setPatientResults(Array.isArray(results) ? results : []);
        } catch {
          setPatientResults([]);
        } finally {
          setSearchingPatients(false);
        }
      }, 350);
      return () => clearTimeout(timer);
    }
    setPatientResults([]);
    return undefined;
  }, [patientSearch]);

  const fetchDoctorsAndSlots = useCallback(async () => {
    setLoadingDoctors(true);
    try {
      const deptFilter = selectedDept === 'All Departments' ? '' : selectedDept;
      const data = await receptionistService.getDoctorAvailability(appointmentDate, deptFilter);
      const list = Array.isArray(data) ? data : [];
      setDoctorsList(list);

      if (initialDoctorId && !selectedDoctor) {
        const found = list.find((d) => String(d.doctorId) === String(initialDoctorId));
        if (found) setSelectedDoctor(found);
      } else if (selectedDoctor) {
        const refreshed = list.find((d) => String(d.doctorId) === String(selectedDoctor.doctorId));
        if (refreshed) {
          setSelectedDoctor(refreshed);
          if (selectedSlot && !refreshed.availableSlots?.includes(selectedSlot)) {
            setSelectedSlot('');
          }
        }
      }
    } catch {
      setDoctorsList([]);
    } finally {
      setLoadingDoctors(false);
    }
  }, [appointmentDate, selectedDept, initialDoctorId]);

  useEffect(() => {
    fetchDoctorsAndSlots();
  }, [fetchDoctorsAndSlots]);

  const handleConfirmAllocation = async (e) => {
    e.preventDefault();
    setBookingError('');

    if (!selectedPatient) {
      setBookingError('Please search and select a patient first.');
      return;
    }
    if (!selectedDoctor) {
      setBookingError('Please select a consulting practitioner.');
      return;
    }
    if (!selectedSlot) {
      setBookingError('Please select an available consultation time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        patientId: selectedPatient.id,
        doctorId: selectedDoctor.doctorId,
        appointmentDate,
        timeSlot: selectedSlot,
        reasonForVisit: reasonForVisit.trim() || 'General OPD Consultation',
        isWalkIn,
      };
      const result = await receptionistService.allocatePatient(payload);
      setConfirmedAppointment(result);
    } catch (err) {
      setBookingError(
        err.response?.data?.message || err.message || 'Unable to allocate slot. Please check for double-booking.'
      );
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
    <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
      <PageHeader
        title="Patient Allocation & Slot Assignment"
        subtitle="Match registered patients to available doctors and confirm outpatient time slots."
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigate('/receptionist/queue')}>
            <ClockIcon size={15} />
            Live OPD Queue
          </Button>
        }
      />

      {confirmedAppointment ? (
        <Card style={{ border: '1px solid #99F6E4', backgroundColor: '#F0FDFA' }}>
          <div style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
            <div
              style={{
                width: '60px',
                height: '60px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#CCFBF1',
                color: 'var(--primary-800)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
              }}
            >
              <CheckCircleIcon size={28} />
            </div>

            <h2 style={{ margin: '0 0 0.4rem', fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary-900)' }}>
              Appointment Confirmed & Logged
            </h2>
            <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Slot reservation validated cleanly against practitioner schedule.
            </p>

            <div
              style={{
                display: 'inline-block',
                textAlign: 'left',
                backgroundColor: '#FFFFFF',
                border: '1px dashed var(--primary-500)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.25rem 2rem',
                marginBottom: '1.5rem',
                minWidth: '280px',
                maxWidth: '100%',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1.5rem',
                  paddingBottom: '0.75rem',
                  marginBottom: '0.75rem',
                  borderBottom: '1px solid var(--border-light)',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Appointment #
                  </div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--primary-800)', fontFamily: 'monospace' }}>
                    {confirmedAppointment.appointmentNumber}
                  </div>
                </div>
                <StatusBadge status={confirmedAppointment.status} />
              </div>

              <div className="ms-form-grid-2" style={{ gap: '0.65rem', fontSize: '0.88rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Patient: </span>
                  <strong>{confirmedAppointment.patientName}</strong> ({confirmedAppointment.patientCode})
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Doctor: </span>
                  <strong>{confirmedAppointment.doctorName}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Date: </span>
                  <strong>{formatDate(appointmentDate)}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Slot: </span>
                  <strong>{selectedSlot}</strong>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Button variant="primary" onClick={() => navigate('/receptionist/queue')}>
                View Live Patient Queue
              </Button>
              <Button variant="secondary" onClick={handleResetAllocation}>
                Allocate Another Patient
              </Button>
              <Button variant="outline" onClick={() => navigate('/receptionist/appointments')}>
                Appointment Registry
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <form onSubmit={handleConfirmAllocation} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {bookingError && (
            <ToastBanner
              type="error"
              title="Allocation Error"
              message={bookingError}
              onClose={() => setBookingError('')}
            />
          )}

          {/* Step 1: Select Patient */}
          <Card title="1. Select Patient" subtitle="Search an existing registered patient or register a new walk-in record.">
            {selectedPatient ? (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  padding: '0.9rem 1.15rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: '#F0FDFA',
                  border: '1px solid #99F6E4',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: 'var(--primary-600)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <CheckCircleIcon size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{selectedPatient.fullName}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Patient Code: <strong>{selectedPatient.patientCode}</strong>
                      {selectedPatient.phoneNumber ? ` • ${selectedPatient.phoneNumber}` : ''}
                    </div>
                  </div>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setSelectedPatient(null)}>
                  Change Patient
                </Button>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ flex: '1 1 260px', position: 'relative' }}>
                    <SearchIcon
                      size={15}
                      style={{
                        position: 'absolute',
                        left: '0.75rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)',
                        pointerEvents: 'none',
                      }}
                    />
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Type at least 2 characters (name, PAT-... code, or phone)..."
                      value={patientSearch}
                      onChange={(e) => setPatientSearch(e.target.value)}
                      style={{ paddingLeft: '2.25rem' }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate('/receptionist/patient-registration')}
                  >
                    + Register New Patient
                  </Button>
                </div>

                {searchingPatients && (
                  <p style={{ margin: '0.6rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Searching registry...
                  </p>
                )}

                {patientResults.length > 0 && (
                  <div
                    style={{
                      marginTop: '0.75rem',
                      maxHeight: '220px',
                      overflowY: 'auto',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    {patientResults.map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => {
                          setSelectedPatient(pt);
                          setPatientResults([]);
                          setPatientSearch('');
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '0.75rem 1rem',
                          border: 'none',
                          borderBottom: '1px solid var(--border-light)',
                          backgroundColor: '#FFFFFF',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                            {pt.fullName}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {pt.patientCode} • {pt.phoneNumber} • {pt.gender}
                          </div>
                        </div>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-700)' }}>
                          Select
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Step 2: Department & Doctor Selection */}
          <Card title="2. Select Department & Doctor" subtitle="Choose consulting specialist for outpatient care.">
            <div className="ms-form-grid-2" style={{ marginBottom: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="alloc-dept" className="form-label">Filter Department</label>
                <select
                  id="alloc-dept"
                  className="form-select"
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="alloc-date" className="form-label">Consultation Date</label>
                <input
                  id="alloc-date"
                  type="date"
                  className="form-input"
                  min={toLocalDateString()}
                  value={appointmentDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      setAppointmentDate(e.target.value);
                      setSelectedSlot('');
                    }
                  }}
                />
              </div>
            </div>

            {loadingDoctors ? (
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: 0 }}>
                Loading practitioner schedules...
              </p>
            ) : doctorsList.length === 0 ? (
              <EmptyState
                icon={<UsersIcon size={22} />}
                title="No practitioners found"
                description="No doctors are listed for this department and date."
              />
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                  gap: '0.85rem',
                }}
              >
                {doctorsList.map((doc) => {
                  const isAvailable = Boolean(doc.isAvailable);
                  const isChosen = String(selectedDoctor?.doctorId) === String(doc.doctorId);

                  return (
                    <button
                      key={doc.doctorId}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => {
                        setSelectedDoctor(doc);
                        setSelectedSlot('');
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '0.95rem 1rem',
                        borderRadius: 'var(--radius-md)',
                        border: isChosen ? '2px solid var(--primary-600)' : '1px solid var(--border-color)',
                        backgroundColor: isChosen ? '#F0FDFA' : isAvailable ? '#FFFFFF' : 'var(--bg-subtle)',
                        cursor: isAvailable ? 'pointer' : 'not-allowed',
                        opacity: isAvailable ? 1 : 0.65,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-main)' }}>
                            {doc.doctorName}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {doc.specialization} • {doc.qualification || 'MBBS'}
                          </div>
                        </div>
                        <StatusBadge status={isAvailable ? 'ACTIVE' : 'INACTIVE'} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        <span>Fee: <strong>{formatCurrency(doc.consultationFee ?? 0)}</strong></span>
                        <span>{doc.availableSlots?.length || 0} slots open</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Step 3: Time Slot & Visit Reason */}
          {selectedDoctor && (
            <Card
              title={`3. Confirm Slot with ${selectedDoctor.doctorName}`}
              subtitle={`Open consultation times on ${formatDate(appointmentDate)}`}
            >
              <div style={{ marginBottom: '1.15rem' }}>
                <span className="form-label">Available Time Windows ({selectedDoctor.availableSlots?.length || 0})</span>
                {!selectedDoctor.availableSlots || selectedDoctor.availableSlots.length === 0 ? (
                  <p style={{ margin: '0.35rem 0 0', fontSize: '0.86rem', color: '#B45309' }}>
                    All consultation slots are booked on this date. Please select another date.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.45rem' }}>
                    {selectedDoctor.availableSlots.map((slot) => {
                      const chosen = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          style={{
                            padding: '0.45rem 0.9rem',
                            borderRadius: 'var(--radius-md)',
                            border: chosen ? '2px solid var(--primary-700)' : '1px solid var(--border-color)',
                            backgroundColor: chosen ? 'var(--primary-600)' : '#FFFFFF',
                            color: chosen ? '#FFFFFF' : 'var(--text-main)',
                            fontWeight: 700,
                            fontSize: '0.84rem',
                            cursor: 'pointer',
                          }}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="alloc-reason" className="form-label">Chief Complaint / Reason for Visit</label>
                <input
                  id="alloc-reason"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Follow-up cardiology consultation, acute fever evaluation"
                  value={reasonForVisit}
                  onChange={(e) => setReasonForVisit(e.target.value)}
                />
              </div>

              <label
                htmlFor="alloc-walkin"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  marginBottom: '1.25rem',
                }}
              >
                <input
                  id="alloc-walkin"
                  type="checkbox"
                  checked={isWalkIn}
                  onChange={(e) => setIsWalkIn(e.target.checked)}
                />
                Walk-in patient present at lobby — dispatch immediately to OPD Waiting Queue
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
                <Button type="button" variant="outline" onClick={handleResetAllocation} disabled={submitting}>
                  Reset Selection
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  disabled={!selectedPatient || !selectedSlot}
                >
                  Confirm & Allocate Appointment
                </Button>
              </div>
            </Card>
          )}
        </form>
      )}
    </div>
  );
};

export default PatientAllocationPage;
