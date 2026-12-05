import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import patientService from '../../services/patientService';
import { ROUTES } from '../../utils/constants';

export const PatientProfilePage = () => {
  const { user, profile } = useAuth();
  const [patientData, setPatientData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchPatientData = async () => {
      try {
        const data = await patientService.getProfile();
        if (isMounted && data) {
          setPatientData(data);
        }
      } catch (err) {
        console.warn('Could not load patient profile:', err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchPatientData();
    return () => {
      isMounted = false;
    };
  }, []);

  const fullName =
    patientData?.fullName ||
    (patientData?.firstName ? `${patientData.firstName} ${patientData.lastName || ''}`.trim() : '') ||
    (profile?.firstName ? `${profile.firstName} ${profile.lastName || ''}`.trim() : '') ||
    user?.user_metadata?.full_name ||
    'Patient';

  const email = patientData?.email || user?.email || profile?.email || '—';
  const phone = patientData?.phoneNumber || profile?.phoneNumber || '—';
  const patientCode = patientData?.patientCode || 'PAT-PENDING';
  const bloodGroup = patientData?.bloodGroup || '—';
  const dateOfBirth = patientData?.dateOfBirth || '—';
  const gender = patientData?.gender || '—';
  const emergencyName = patientData?.emergencyContactName || '—';
  const emergencyPhone = patientData?.emergencyContactPhone || '—';
  const address = patientData?.addressLine || '—';
  const allergies = patientData?.knownAllergies || 'None reported';

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#0d9488',
              backgroundColor: 'rgba(13, 148, 136, 0.1)',
              padding: '0.2rem 0.55rem',
              borderRadius: '4px',
            }}
          >
            Phase 2 Layout Integration Active
          </span>
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
          My Profile & Health Identity
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.925rem', marginTop: '0.35rem' }}>
          Manage your verified hospital demographic record, emergency contacts, and vital medical tags.
        </p>
      </div>

      {/* Main Profile Card */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
          overflow: 'hidden',
          marginBottom: '1.5rem',
        }}
      >
        {/* Card Header with Patient Identity */}
        <div
          style={{
            padding: '1.5rem 2rem',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#0f172a',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#0d9488',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.35rem',
                fontWeight: 800,
                color: '#ffffff',
                boxShadow: '0 2px 8px rgba(13, 148, 136, 0.4)',
              }}
            >
              {fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: '#ffffff' }}>
                {fullName}
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem' }}>
                <span
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    backgroundColor: 'rgba(20, 184, 166, 0.25)',
                    color: '#2dd4bf',
                    padding: '0.15rem 0.55rem',
                    borderRadius: '4px',
                    fontFamily: 'monospace',
                  }}
                >
                  ID: {patientCode}
                </span>
                <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                  ROLE_PATIENT
                </span>
              </div>
            </div>
          </div>

          <Link
            to={ROUTES.PATIENT_COMPLETE_PROFILE || '/patient/complete-profile'}
            style={{
              padding: '0.55rem 1.15rem',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              textDecoration: 'none',
              boxShadow: '0 2px 4px rgba(13, 148, 136, 0.3)',
            }}
          >
            Edit Profile Details →
          </Link>
        </div>

        {/* Profile Information Grid */}
        <div style={{ padding: '2rem' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
              Loading patient identity details...
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1.5rem',
              }}
            >
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Full Name
                </label>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginTop: '0.25rem' }}>
                  {fullName}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Email Address
                </label>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginTop: '0.25rem' }}>
                  {email}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Phone Number
                </label>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginTop: '0.25rem' }}>
                  {phone}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Date of Birth / Age
                </label>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginTop: '0.25rem' }}>
                  {dateOfBirth}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Gender
                </label>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginTop: '0.25rem' }}>
                  {gender}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Blood Group
                </label>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginTop: '0.25rem' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px',
                      backgroundColor: 'rgba(239, 68, 68, 0.1)',
                      color: '#b91c1c',
                      fontWeight: 700,
                    }}
                  >
                    {bloodGroup}
                  </span>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Emergency Contact
                </label>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginTop: '0.25rem' }}>
                  {emergencyName} ({emergencyPhone})
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Address Line
                </label>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginTop: '0.25rem' }}>
                  {address}
                </div>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Known Allergies & Medical Warnings
                </label>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginTop: '0.25rem' }}>
                  {allergies}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Architecture Card */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1.5rem 2rem',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
        }}
      >
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
          PostgreSQL Identity Link
        </h3>
        <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0, lineHeight: 1.6 }}>
          This profile is bound to <code>public.patients</code> record {patientData?.patientCode ? <code>({patientData.patientCode})</code> : ''} with Supabase Auth ID <code>{user?.id || '—'}</code>.
          Changes saved here synchronize with doctor consultation records and laboratory orders.
        </p>
        <div style={{ marginTop: '0.9rem' }}>
          <Link
            to={ROUTES.PATIENT_LINK_WALKIN || '/patient/link-walkin'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1d4ed8',
              fontSize: '0.82rem',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Visited as a walk-in previously? Link existing walk-in record
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PatientProfilePage;

