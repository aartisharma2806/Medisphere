import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import patientService from '../../services/patientService';
import { ROUTES } from '../../utils/constants';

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
      setError(err.response?.data?.message || 'Unable to connect to healthcare server. Please retry.');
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

  const formatDateTime = (isoString) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const getStatusBadge = (status) => {
    const s = (status || '').toUpperCase();
    if (s === 'CONFIRMED' || s === 'COMPLETED' || s === 'VERIFIED') {
      return { bg: 'rgba(16, 185, 129, 0.1)', color: '#059669', border: '#a7f3d0' };
    }
    if (s === 'SCHEDULED' || s === 'ACTIVE') {
      return { bg: 'rgba(13, 148, 136, 0.1)', color: '#0d9488', border: '#99f6e4' };
    }
    if (s === 'WAITING' || s === 'CHECKED_IN') {
      return { bg: 'rgba(245, 158, 11, 0.1)', color: '#d97706', border: '#fde68a' };
    }
    if (s === 'CANCELLED') {
      return { bg: 'rgba(239, 68, 68, 0.1)', color: '#dc2626', border: '#fecaca' };
    }
    return { bg: 'rgba(100, 116, 139, 0.1)', color: '#475569', border: '#cbd5e1' };
  };

  if (loading) {
    return (
      <div style={{ padding: '3rem 1rem', textAlign: 'center', maxWidth: '1100px', margin: '0 auto' }}>
        <div
          style={{
            display: 'inline-block',
            width: '40px',
            height: '40px',
            border: '3px solid #e2e8f0',
            borderTopColor: '#0d9488',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <p style={{ marginTop: '1rem', color: '#64748b', fontSize: '0.925rem', fontWeight: 500 }}>
          Loading your verified medical dashboard...
        </p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '1rem' }}>
        <div
          style={{
            backgroundColor: '#fff1f2',
            border: '1px solid #fecdd3',
            borderRadius: '12px',
            padding: '2rem',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: '#ffe4e6',
              color: '#e11d48',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#9f1239', margin: '0 0 0.5rem' }}>
            Dashboard Synchronization Error
          </h2>
          <p style={{ color: '#be123c', fontSize: '0.925rem', maxWidth: '500px', margin: '0 auto 1.5rem' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={fetchDashboardData}
            style={{
              padding: '0.6rem 1.5rem',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const upcomingAppt = dashboardData?.nextUpcomingAppointment;

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      {/* 1. Welcome & Identity Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '1.75rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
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
              Patient Health Portal
            </span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
            Welcome back, {patientName}
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Access clinical consultations, verified lab results, and active prescriptions.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span
            style={{
              fontSize: '0.85rem',
              fontWeight: 700,
              backgroundColor: '#f1f5f9',
              color: '#0f172a',
              padding: '0.4rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontFamily: 'monospace',
            }}
          >
            ID: {patientCode}
          </span>
          <Link
            to="/patient/book-appointment"
            style={{
              padding: '0.55rem 1.25rem',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 600,
              textDecoration: 'none',
              boxShadow: '0 2px 6px rgba(13, 148, 136, 0.3)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Book Appointment
          </Link>
        </div>
      </div>

      {/* 2. Profile Incomplete Alert */}
      {dashboardData && dashboardData.isProfileComplete === false && (
        <div
          style={{
            backgroundColor: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '10px',
            padding: '1rem 1.25rem',
            marginBottom: '1.75rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'rgba(245, 158, 11, 0.15)',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <div>
              <strong style={{ color: '#92400e', fontSize: '0.875rem' }}>Profile Incomplete:</strong>{' '}
              <span style={{ color: '#78350f', fontSize: '0.875rem' }}>
                Please add blood group and emergency contact details to finalize your hospital EHR record.
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link
              to={ROUTES.PATIENT_LINK_WALKIN || '/patient/link-walkin'}
              style={{
                padding: '0.4rem 0.85rem',
                backgroundColor: '#ffffff',
                border: '1px solid #d97706',
                color: '#92400e',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              Link Walk-In Record
            </Link>
            <Link
              to={ROUTES.PATIENT_COMPLETE_PROFILE || '/patient/complete-profile'}
              style={{
                padding: '0.4rem 0.85rem',
                backgroundColor: '#d97706',
                color: '#ffffff',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              Complete Profile →
            </Link>
          </div>
        </div>
      )}

      {/* 3. Real Database KPI Metrics Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.25rem',
          marginBottom: '1.75rem',
        }}
      >
        {/* KPI 1: Upcoming Appointments */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Upcoming Consultations
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(13, 148, 136, 0.1)', color: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
          </div>
          <div style={{ fontSize: '1.875rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
            {dashboardData?.upcomingAppointmentsCount ?? 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.5rem' }}>
            {upcomingAppt ? `Next: ${upcomingAppt.specialization}` : 'No upcoming visits'}
          </div>
        </div>

        {/* KPI 2: Completed Appointments */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Completed Visits
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
          </div>
          <div style={{ fontSize: '1.875rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
            {dashboardData?.completedAppointmentsCount ?? 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.5rem' }}>
            Past outpatient consultations
          </div>
        </div>

        {/* KPI 3: Active Prescriptions */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Active Prescriptions
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                <line x1="8.5" y1="8.5" x2="15.5" y2="15.5" />
              </svg>
            </div>
          </div>
          <div style={{ fontSize: '1.875rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
            {dashboardData?.activePrescriptionsCount ?? 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.5rem' }}>
            {dashboardData?.activePrescriptionsCount > 0 ? 'Medication courses active' : 'No active courses'}
          </div>
        </div>

        {/* KPI 4: Available Lab Reports */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Diagnostic Reports
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(168, 85, 247, 0.1)', color: '#9333ea', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 18h12" />
                <path d="M10 22h4" />
                <path d="m7 18 3-7V3h4v8l3 7" />
              </svg>
            </div>
          </div>
          <div style={{ fontSize: '1.875rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
            {dashboardData?.availableLabReportsCount ?? 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.5rem' }}>
            Verified lab test files
          </div>
        </div>
      </div>

      {/* 4. Two-Column Layout: Next Upcoming Consultation & Quick Actions */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '1.5rem',
          marginBottom: '1.75rem',
        }}
      >
        {/* Next Appointment Card */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Next Upcoming Consultation
              </h2>
              {upcomingAppt && (
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '6px',
                    backgroundColor: getStatusBadge(upcomingAppt.status).bg,
                    color: getStatusBadge(upcomingAppt.status).color,
                    border: `1px solid ${getStatusBadge(upcomingAppt.status).border}`,
                  }}
                >
                  {upcomingAppt.status}
                </span>
              )}
            </div>

            {upcomingAppt ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(13, 148, 136, 0.12)',
                      color: '#0d9488',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '1rem',
                    }}
                  >
                    Dr
                  </div>
                  <div>
                    <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                      {upcomingAppt.doctorName}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#0d9488', fontWeight: 600 }}>
                      {upcomingAppt.specialization}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    padding: '0.75rem 1rem',
                    marginBottom: '1rem',
                    border: '1px solid #f1f5f9',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1e293b' }}>
                      {formatDateTime(upcomingAppt.scheduledStartTime)}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    Reason: {upcomingAppt.reasonForVisit || 'General Clinical Consultation'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem', fontFamily: 'monospace' }}>
                    Reference: #{upcomingAppt.appointmentNumber}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem', color: '#64748b' }}>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    backgroundColor: '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 0.75rem',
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
                <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>
                  No upcoming consultations
                </p>
                <p style={{ margin: '0.25rem 0 1rem', fontSize: '0.8rem', color: '#94a3b8' }}>
                  Schedule a visit with any attending physician.
                </p>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
            <Link
              to="/patient/appointments"
              style={{
                flex: 1,
                padding: '0.55rem',
                backgroundColor: '#f8fafc',
                color: '#334155',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.825rem',
                fontWeight: 600,
                textAlign: 'center',
                textDecoration: 'none',
              }}
            >
              All Appointments
            </Link>
            <Link
              to="/patient/book-appointment"
              style={{
                flex: 1,
                padding: '0.55rem',
                backgroundColor: '#0d9488',
                color: '#ffffff',
                borderRadius: '8px',
                fontSize: '0.825rem',
                fontWeight: 600,
                textAlign: 'center',
                textDecoration: 'none',
              }}
            >
              Book New Slot
            </Link>
          </div>
        </div>

        {/* Quick Health Services Navigation */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
          }}
        >
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 1rem' }}>
            Health Services & Portals
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <Link
              to="/patient/book-appointment"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                textDecoration: 'none',
                color: '#0f172a',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '6px', backgroundColor: 'rgba(13, 148, 136, 0.12)', color: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="12" y1="14" x2="12" y2="18" />
                    <line x1="10" y1="16" x2="14" y2="16" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Book Clinical Consultation</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Select specialist and discover open slots</div>
                </div>
              </div>
              <span style={{ color: '#0d9488', fontSize: '0.9rem', fontWeight: 700 }}>→</span>
            </Link>

            <Link
              to="/patient/prescriptions"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                textDecoration: 'none',
                color: '#0f172a',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '6px', backgroundColor: 'rgba(59, 130, 246, 0.12)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                    <line x1="8.5" y1="8.5" x2="15.5" y2="15.5" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Prescriptions & Medications</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Review doctor orders and active refills</div>
                </div>
              </div>
              <span style={{ color: '#2563eb', fontSize: '0.9rem', fontWeight: 700 }}>→</span>
            </Link>

            <Link
              to="/patient/lab-reports"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                textDecoration: 'none',
                color: '#0f172a',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '6px', backgroundColor: 'rgba(168, 85, 247, 0.12)', color: '#9333ea', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 18h12" />
                    <path d="M10 22h4" />
                    <path d="m7 18 3-7V3h4v8l3 7" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Diagnostic Laboratory Reports</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Download verified test findings and panels</div>
                </div>
              </div>
              <span style={{ color: '#9333ea', fontSize: '0.9rem', fontWeight: 700 }}>→</span>
            </Link>

            <Link
              to="/patient/medical-records"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                textDecoration: 'none',
                color: '#0f172a',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '6px', backgroundColor: 'rgba(100, 116, 139, 0.12)', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Electronic Health Records (EHR)</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Complete hospital clinical history and allergies</div>
                </div>
              </div>
              <span style={{ color: '#475569', fontSize: '0.9rem', fontWeight: 700 }}>→</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 5. Real Activity Timeline */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1.5rem',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
        }}
      >
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 1rem' }}>
          Recent Health Activity Timeline
        </h2>

        {dashboardData?.recentActivities && dashboardData.recentActivities.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {dashboardData.recentActivities.map((act) => {
              const badge = getStatusBadge(act.status);
              return (
                <div
                  key={act.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.85rem 1rem',
                    borderRadius: '8px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #f1f5f9',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        backgroundColor:
                          act.type === 'APPOINTMENT'
                            ? 'rgba(13, 148, 136, 0.12)'
                            : act.type === 'PRESCRIPTION'
                            ? 'rgba(59, 130, 246, 0.12)'
                            : 'rgba(168, 85, 247, 0.12)',
                        color:
                          act.type === 'APPOINTMENT'
                            ? '#0d9488'
                            : act.type === 'PRESCRIPTION'
                            ? '#2563eb'
                            : '#9333ea',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {act.type === 'APPOINTMENT' && (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                        </svg>
                      )}
                      {act.type === 'PRESCRIPTION' && (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                        </svg>
                      )}
                      {act.type === 'LAB_REPORT' && (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M6 18h12" />
                          <path d="M10 22h4" />
                          <path d="m7 18 3-7V3h4v8l3 7" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>{act.title}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{act.description}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{formatDateTime(act.timestamp)}</span>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '0.2rem 0.55rem',
                        borderRadius: '4px',
                        backgroundColor: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                      }}
                    >
                      {act.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#64748b' }}>
            <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>
              No recent clinical events
            </p>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>
              Your consultations, prescriptions, and lab tests will automatically appear here once scheduled.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDashboard;
