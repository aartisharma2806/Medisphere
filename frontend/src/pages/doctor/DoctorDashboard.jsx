import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import doctorService from '../../services/doctorService';

export const DoctorDashboard = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  // Active consultation modal state
  const [activeConsultationAppt, setActiveConsultationAppt] = useState(null);
  const [consultationForm, setConsultationForm] = useState({
    chiefComplaint: '',
    symptoms: '',
    diagnosis: '',
    clinicalNotes: '',
    treatmentPlan: '',
    followUpInstructions: '',
    status: 'COMPLETED',
  });
  const [savingConsultation, setSavingConsultation] = useState(false);

  // Quick Prescription modal state
  const [quickRxAppt, setQuickRxAppt] = useState(null);
  const [rxForm, setRxForm] = useState({
    medicationName: '',
    dosage: '',
    frequency: 'Twice daily after meals',
    duration: '5 days',
    instructions: 'Take with full glass of water.',
  });
  const [savingRx, setSavingRx] = useState(false);

  // Selected appointment details modal
  const [selectedAppt, setSelectedAppt] = useState(null);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await doctorService.getDashboardOverview();
      setData(result);
    } catch (err) {
      console.error('Failed to load doctor dashboard overview:', err);
      setError('Unable to load clinical overview. Please verify your connection or try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const rawName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ''}`.trim()
    : user?.user_metadata?.first_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
      : 'Physician';
  const doctorName = rawName.startsWith('Dr.') ? rawName : `Dr. ${rawName}`;

  const currentDateFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  // Handle Consultation Modal Open
  const handleStartConsultation = (appt) => {
    setActiveConsultationAppt(appt);
    setConsultationForm({
      chiefComplaint: appt.reasonForVisit || '',
      symptoms: '',
      diagnosis: '',
      clinicalNotes: '',
      treatmentPlan: '',
      followUpInstructions: 'Return in 7 days if symptoms persist.',
      status: 'COMPLETED',
    });
  };

  // Submit Consultation
  const handleSaveConsultation = async (e) => {
    e.preventDefault();
    if (!consultationForm.diagnosis.trim()) {
      alert('Please provide a clinical diagnosis.');
      return;
    }
    setSavingConsultation(true);
    try {
      await doctorService.saveConsultation({
        appointmentId: activeConsultationAppt.id,
        patientId: activeConsultationAppt.patientId,
        ...consultationForm,
      });
      setActiveConsultationAppt(null);
      await fetchDashboardData();
    } catch (err) {
      console.error('Failed to save consultation:', err);
      alert('Could not save consultation: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingConsultation(false);
    }
  };

  // Submit Quick Prescription
  const handleSavePrescription = async (e) => {
    e.preventDefault();
    if (!rxForm.medicationName.trim() || !rxForm.dosage.trim()) {
      alert('Medication name and dosage are required.');
      return;
    }
    setSavingRx(true);
    try {
      await doctorService.createPrescription({
        patientId: quickRxAppt.patientId,
        ...rxForm,
      });
      setQuickRxAppt(null);
      await fetchDashboardData();
    } catch (err) {
      console.error('Failed to issue prescription:', err);
      alert('Could not issue prescription: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingRx(false);
    }
  };

  const getStatusBadgeStyle = (status) => {
    switch (status?.toUpperCase()) {
      case 'IN_PROGRESS':
        return { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', label: 'In Consultation' };
      case 'COMPLETED':
        return { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0', label: 'Completed' };
      case 'WAITING':
      case 'CHECKED_IN':
        return { bg: '#fefce8', color: '#a16207', border: '#fef08a', label: 'In Waiting Room' };
      case 'CANCELLED':
        return { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca', label: 'Cancelled' };
      default:
        return { bg: '#f8fafc', color: '#475569', border: '#e2e8f0', label: 'Scheduled' };
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return '--:--';
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return isoString;
    }
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* 1. Header Greeting & Clinical Status Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          backgroundColor: '#ffffff',
          padding: '1.35rem 1.6rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              {getGreeting()}, {doctorName}
            </h1>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: '9999px',
                backgroundColor: '#f0fdf4',
                color: '#15803d',
                border: '1px solid #bbf7d0',
              }}
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#22c55e' }} />
              On Duty • {data?.specialization || 'Attending Physician'}
            </span>
          </div>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.875rem', color: '#64748b' }}>
            Here's your clinical overview for today.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {/* Current Date Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.45rem 0.85rem',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '0.825rem',
              color: '#334155',
              fontWeight: 600,
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>{currentDateFormatted}</span>
          </div>

          {/* Quick Action: Start Consultation */}
          <button
            type="button"
            onClick={() => {
              if (data?.todaySchedule?.length > 0) {
                handleStartConsultation(data.todaySchedule[0]);
              } else {
                navigate('/doctor/consultations');
              }
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              fontSize: '0.85rem',
              fontWeight: 600,
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(13, 148, 136, 0.25)',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#0f766e')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#0d9488')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>New Consultation</span>
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div
          style={{
            padding: '1rem 1.25rem',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '10px',
            color: '#b91c1c',
            fontSize: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchDashboardData}
            style={{
              background: 'none',
              border: 'none',
              color: '#b91c1c',
              fontWeight: 700,
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* 2. Four KPI Statistic Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '1rem',
        }}
      >
        {/* KPI 1: Today's Appointments */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              backgroundColor: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Today's Appointments
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, marginTop: '0.15rem' }}>
              {loading ? '--' : data?.todayAppointmentsCount ?? 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#2563eb', marginTop: '0.2rem', fontWeight: 500 }}>
              Scheduled for today
            </div>
          </div>
        </div>

        {/* KPI 2: Pending Consultations */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              backgroundColor: '#fffbeb',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Pending Consultations
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, marginTop: '0.15rem' }}>
              {loading ? '--' : data?.pendingConsultationsCount ?? 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#d97706', marginTop: '0.2rem', fontWeight: 500 }}>
              Awaiting examination
            </div>
          </div>
        </div>

        {/* KPI 3: Completed Consultations */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              backgroundColor: '#f0fdf4',
              color: '#16a34a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Completed Consultations
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, marginTop: '0.15rem' }}>
              {loading ? '--' : data?.completedConsultationsCount ?? 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#16a34a', marginTop: '0.2rem', fontWeight: 500 }}>
              Finished clinical records
            </div>
          </div>
        </div>

        {/* KPI 4: Total Assigned Patients */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              backgroundColor: '#f0fdfa',
              color: '#0d9488',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Assigned Patients
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, marginTop: '0.15rem' }}>
              {loading ? '--' : data?.totalAssignedPatientsCount ?? 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#0d9488', marginTop: '0.2rem', fontWeight: 500 }}>
              In your care registry
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main Workspace: Two-Column Clinical Schedule & Consultations */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)',
          gap: '1.5rem',
        }}
      >
        {/* LEFT SECTION: Today's Appointment Schedule */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '1.15rem 1.35rem',
              borderBottom: '1px solid #f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Today's Appointment Schedule
              </h2>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.775rem', color: '#64748b' }}>
                Patients scheduled for clinical examination today
              </p>
            </div>
            <Link
              to="/doctor/appointments"
              style={{
                fontSize: '0.8rem',
                fontWeight: 600,
                color: '#0d9488',
                textDecoration: 'none',
              }}
            >
              View Full Schedule →
            </Link>
          </div>

          {/* List Content */}
          <div style={{ padding: '0.85rem 1.35rem', flex: 1 }}>
            {loading ? (
              <div style={{ padding: '3rem 1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.875rem' }}>
                Loading appointment schedule...
              </div>
            ) : !data?.todaySchedule || data.todaySchedule.length === 0 ? (
              <div
                style={{
                  padding: '3.5rem 1.5rem',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    backgroundColor: '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#94a3b8',
                  }}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: '#334155', fontSize: '0.925rem' }}>No appointments today</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.2rem' }}>
                    There are no patient appointments scheduled on your calendar for today.
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {data.todaySchedule.map((appt) => {
                  const statusInfo = getStatusBadgeStyle(appt.status);
                  const isDone = appt.status === 'COMPLETED';

                  return (
                    <div
                      key={appt.id}
                      style={{
                        padding: '1rem',
                        borderRadius: '10px',
                        border: '1px solid #f1f5f9',
                        backgroundColor: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.03)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#f1f5f9';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      {/* Left: Time & Patient Identity */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div
                          style={{
                            textAlign: 'center',
                            minWidth: '70px',
                            padding: '0.45rem 0.6rem',
                            backgroundColor: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px',
                          }}
                        >
                          <div style={{ fontSize: '0.825rem', fontWeight: 800, color: '#0f172a' }}>
                            {formatTime(appt.scheduledStartTime)}
                          </div>
                          <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 500 }}>
                            {appt.appointmentType || 'Consultation'}
                          </div>
                        </div>

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.925rem', color: '#0f172a' }}>
                              {appt.patientName}
                            </span>
                            <span
                              style={{
                                fontSize: '0.7rem',
                                color: '#64748b',
                                backgroundColor: '#f1f5f9',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                fontWeight: 600,
                              }}
                            >
                              {appt.patientCode}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.25rem', fontSize: '0.775rem', color: '#64748b' }}>
                            {appt.patientAge && <span>Age: {appt.patientAge}y</span>}
                            {appt.patientGender && <span>• {appt.patientGender}</span>}
                            {appt.patientBloodGroup && <span>• Blood: {appt.patientBloodGroup}</span>}
                            {appt.reasonForVisit && (
                              <span style={{ color: '#475569', fontStyle: 'italic', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                • "{appt.reasonForVisit}"
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Status & Action CTA */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            backgroundColor: statusInfo.bg,
                            color: statusInfo.color,
                            border: `1px solid ${statusInfo.border}`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {statusInfo.label}
                        </span>

                        {!isDone ? (
                          <button
                            type="button"
                            onClick={() => handleStartConsultation(appt)}
                            style={{
                              padding: '0.45rem 0.85rem',
                              backgroundColor: '#0d9488',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <span>Start Consultation</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedAppt(appt)}
                            style={{
                              padding: '0.45rem 0.75rem',
                              backgroundColor: '#ffffff',
                              color: '#475569',
                              border: '1px solid #e2e8f0',
                              borderRadius: '6px',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            View Record
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SECTION: Upcoming Consultations */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '1.15rem 1.35rem',
              borderBottom: '1px solid #f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Upcoming Consultations
              </h2>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.775rem', color: '#64748b' }}>
                Next scheduled patient visits
              </p>
            </div>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#0d9488',
                backgroundColor: '#f0fdfa',
                padding: '2px 8px',
                borderRadius: '9999px',
                border: '1px solid #ccfbf1',
              }}
            >
              {data?.upcomingConsultations?.length || 0} Queued
            </span>
          </div>

          {/* List Content */}
          <div style={{ padding: '0.85rem 1.35rem', flex: 1, maxHeight: '420px', overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: '3rem 1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.875rem' }}>
                Loading upcoming queue...
              </div>
            ) : !data?.upcomingConsultations || data.upcomingConsultations.length === 0 ? (
              <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.875rem' }}>
                No further upcoming appointments queued.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {data.upcomingConsultations.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: '8px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #f1f5f9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>
                          {item.patientName}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>
                          ({item.patientCode})
                        </span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                        {item.reasonForVisit || 'General Clinical Review'}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0d9488' }}>
                        {formatTime(item.scheduledStartTime)}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                        {new Date(item.scheduledStartTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. Secondary Clinical Sections Grid: Recent Prescriptions, Pending Lab Reports, Recent Patient Activity, Today's Schedule */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.5rem',
        }}
      >
        {/* Section A: Recent Patient Activity (Past Consultations) */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '6px',
                  backgroundColor: '#f0fdf4',
                  color: '#16a34a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <h3 style={{ fontSize: '0.925rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Recent Patient Activity
              </h3>
            </div>
            <Link to="/doctor/consultations" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0d9488', textDecoration: 'none' }}>
              All Consultations →
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
            {!data?.recentConsultations || data.recentConsultations.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.825rem' }}>
                No clinical consultations recorded yet.
              </div>
            ) : (
              data.recentConsultations.slice(0, 4).map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: '0.75rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #f1f5f9',
                    backgroundColor: '#f8fafc',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.825rem', color: '#0f172a' }}>{c.patientName}</span>
                    <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                      {new Date(c.consultationDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.775rem', color: '#0d9488', fontWeight: 600, marginTop: '0.2rem' }}>
                    Diagnosis: {c.diagnosis}
                  </div>
                  {c.treatmentPlan && (
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.15rem' }}>
                      Plan: {c.treatmentPlan}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Section B: Pending Lab Reports (Read-Only) */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '6px',
                  backgroundColor: '#f0fdfa',
                  color: '#0d9488',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 18h12" />
                  <path d="M10 22h4" />
                  <path d="m7 18 3-7V3h4v8l3 7" />
                </svg>
              </div>
              <h3 style={{ fontSize: '0.925rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Diagnostic Lab Reports
              </h3>
            </div>
            <Link to="/doctor/lab-reports" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0d9488', textDecoration: 'none' }}>
              View Diagnostics →
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
            {!data?.pendingLabReports || data.pendingLabReports.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.825rem' }}>
                No diagnostic test reports available.
              </div>
            ) : (
              data.pendingLabReports.slice(0, 4).map((l) => (
                <div
                  key={l.id}
                  style={{
                    padding: '0.75rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #f1f5f9',
                    backgroundColor: '#f8fafc',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.825rem', color: '#0f172a' }}>{l.testName}</span>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: '4px',
                        backgroundColor: l.status === 'COMPLETED' ? '#f0fdf4' : '#fffbeb',
                        color: l.status === 'COMPLETED' ? '#15803d' : '#b45309',
                      }}
                    >
                      {l.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '0.2rem' }}>
                    Patient: {l.patientName} ({l.patientCode})
                  </div>
                  {l.resultSummary && (
                    <div style={{ fontSize: '0.72rem', color: '#0d9488', marginTop: '0.15rem' }}>
                      Result: {l.resultSummary}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Section C: Recent Prescriptions */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '6px',
                  backgroundColor: '#eff6ff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                  <line x1="8.5" y1="8.5" x2="15.5" y2="15.5" />
                </svg>
              </div>
              <h3 style={{ fontSize: '0.925rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Recent Prescriptions
              </h3>
            </div>
            <Link to="/doctor/prescriptions" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0d9488', textDecoration: 'none' }}>
              Rx History →
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
            {!data?.recentPrescriptions || data.recentPrescriptions.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.825rem' }}>
                No prescriptions issued recently.
              </div>
            ) : (
              data.recentPrescriptions.slice(0, 4).map((p) => (
                <div
                  key={p.id}
                  style={{
                    padding: '0.75rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #f1f5f9',
                    backgroundColor: '#f8fafc',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.825rem', color: '#0f172a' }}>{p.medicationName}</span>
                    <span style={{ fontSize: '0.7rem', color: '#2563eb', fontWeight: 600 }}>{p.dosage}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                    Patient: {p.patientName} • {p.frequency}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Section D: Today's Schedule Summary */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '6px',
                  backgroundColor: '#fef3c7',
                  color: '#d97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h3 style={{ fontSize: '0.925rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Today's Practice Slots
              </h3>
            </div>
            <Link to="/doctor/schedule" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0d9488', textDecoration: 'none' }}>
              Full Schedule →
            </Link>
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.85rem' }}>
              <div style={{ flex: 1, padding: '0.65rem', backgroundColor: '#f0fdf4', borderRadius: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#16a34a' }}>
                  {data?.todayScheduleSummary?.availableSlots ?? 0}
                </div>
                <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#15803d' }}>Open Slots</div>
              </div>
              <div style={{ flex: 1, padding: '0.65rem', backgroundColor: '#eff6ff', borderRadius: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#2563eb' }}>
                  {data?.todayScheduleSummary?.bookedSlots ?? 0}
                </div>
                <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#1d4ed8' }}>Booked Slots</div>
              </div>
            </div>

            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '0.4rem' }}>
              Available consultation windows:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {data?.todayScheduleSummary?.openSlotTimes?.slice(0, 6).map((slot, idx) => (
                <span
                  key={idx}
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    padding: '3px 7px',
                    borderRadius: '4px',
                    backgroundColor: '#f1f5f9',
                    color: '#334155',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  {slot}
                </span>
              ))}
              {data?.todayScheduleSummary?.openSlotTimes?.length > 6 && (
                <span style={{ fontSize: '0.7rem', color: '#94a3b8', alignSelf: 'center' }}>
                  +{data.todayScheduleSummary.openSlotTimes.length - 6} more
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Consultation Workspace Modal */}
      {activeConsultationAppt && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#f8fafc',
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Clinical Consultation Workspace
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  Patient: <strong style={{ color: '#0f172a' }}>{activeConsultationAppt.patientName}</strong> ({activeConsultationAppt.patientCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveConsultationAppt(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  fontSize: '1.25rem',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveConsultation} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Chief Complaint
                </label>
                <input
                  type="text"
                  value={consultationForm.chiefComplaint}
                  onChange={(e) => setConsultationForm({ ...consultationForm, chiefComplaint: e.target.value })}
                  placeholder="e.g. Acute chest discomfort, persistent fever..."
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Symptoms & Physical Examination
                </label>
                <textarea
                  rows="2"
                  value={consultationForm.symptoms}
                  onChange={(e) => setConsultationForm({ ...consultationForm, symptoms: e.target.value })}
                  placeholder="Recorded vitals, observed symptoms, examination notes..."
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Clinical Diagnosis *
                </label>
                <input
                  type="text"
                  required
                  value={consultationForm.diagnosis}
                  onChange={(e) => setConsultationForm({ ...consultationForm, diagnosis: e.target.value })}
                  placeholder="e.g. Upper Respiratory Tract Infection (J06.9)"
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Treatment Plan & Recommendations
                </label>
                <textarea
                  rows="2"
                  value={consultationForm.treatmentPlan}
                  onChange={(e) => setConsultationForm({ ...consultationForm, treatmentPlan: e.target.value })}
                  placeholder="Therapy regimen, hydration advice, diet modifications..."
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Follow-up Instructions
                </label>
                <input
                  type="text"
                  value={consultationForm.followUpInstructions}
                  onChange={(e) => setConsultationForm({ ...consultationForm, followUpInstructions: e.target.value })}
                  placeholder="e.g. Return in 7 days or if temperature exceeds 38.5C"
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Modal Actions */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '0.75rem',
                  marginTop: '1rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid #e2e8f0',
                }}
              >
                <button
                  type="button"
                  onClick={() => setActiveConsultationAppt(null)}
                  style={{
                    padding: '0.55rem 1rem',
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: '#475569',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setQuickRxAppt(activeConsultationAppt);
                  }}
                  style={{
                    padding: '0.55rem 1rem',
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: '#1d4ed8',
                    cursor: 'pointer',
                  }}
                >
                  + Add Prescription
                </button>

                <button
                  type="submit"
                  disabled={savingConsultation}
                  style={{
                    padding: '0.55rem 1.25rem',
                    backgroundColor: '#0d9488',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    color: '#ffffff',
                    cursor: savingConsultation ? 'not-allowed' : 'pointer',
                  }}
                >
                  {savingConsultation ? 'Saving Record...' : 'Complete & Save Consultation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Quick Prescription Modal */}
      {quickRxAppt && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 110,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              maxWidth: '540px',
              width: '100%',
              overflow: 'hidden',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#f8fafc',
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Issue Digital Prescription
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  For: {quickRxAppt.patientName} ({quickRxAppt.patientCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickRxAppt(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '1.25rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePrescription} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Medication Name *
                </label>
                <input
                  type="text"
                  required
                  value={rxForm.medicationName}
                  onChange={(e) => setRxForm({ ...rxForm, medicationName: e.target.value })}
                  placeholder="e.g. Amoxicillin, Paracetamol..."
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                    Dosage *
                  </label>
                  <input
                    type="text"
                    required
                    value={rxForm.dosage}
                    onChange={(e) => setRxForm({ ...rxForm, dosage: e.target.value })}
                    placeholder="e.g. 500mg, 10ml..."
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                    Frequency
                  </label>
                  <input
                    type="text"
                    value={rxForm.frequency}
                    onChange={(e) => setRxForm({ ...rxForm, frequency: e.target.value })}
                    placeholder="e.g. Twice daily"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                    Duration
                  </label>
                  <input
                    type="text"
                    value={rxForm.duration}
                    onChange={(e) => setRxForm({ ...rxForm, duration: e.target.value })}
                    placeholder="e.g. 7 days"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                    Instructions
                  </label>
                  <input
                    type="text"
                    value={rxForm.instructions}
                    onChange={(e) => setRxForm({ ...rxForm, instructions: e.target.value })}
                    placeholder="e.g. After food"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setQuickRxAppt(null)}
                  style={{ padding: '0.5rem 1rem', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.825rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRx}
                  style={{ padding: '0.5rem 1.25rem', backgroundColor: '#0d9488', border: 'none', borderRadius: '6px', color: '#ffffff', fontWeight: 600, fontSize: '0.825rem', cursor: 'pointer' }}
                >
                  {savingRx ? 'Issuing...' : 'Issue Prescription'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Appointment Details Modal */}
      {selectedAppt && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              maxWidth: '500px',
              width: '100%',
              padding: '1.5rem',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Appointment {selectedAppt.appointmentNumber}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '1.25rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
              <div><strong>Patient:</strong> {selectedAppt.patientName} ({selectedAppt.patientCode})</div>
              <div><strong>Scheduled Time:</strong> {formatTime(selectedAppt.scheduledStartTime)} - {formatTime(selectedAppt.scheduledEndTime)}</div>
              <div><strong>Status:</strong> {selectedAppt.status}</div>
              <div><strong>Reason for Visit:</strong> {selectedAppt.reasonForVisit || 'Not specified'}</div>
              <div><strong>Known Allergies:</strong> {selectedAppt.patientAllergies || 'None reported'}</div>
              <div><strong>Blood Group:</strong> {selectedAppt.patientBloodGroup || 'Unknown'}</div>
            </div>

            <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                style={{ padding: '0.5rem 1rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
