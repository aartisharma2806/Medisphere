import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import patientService from '../../services/patientService';
import { ROUTES } from '../../utils/constants';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import ErrorState from '../../components/common/ErrorState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ShieldCheckIcon } from '../../components/common/Icons';

export const PatientProfilePage = () => {
  const { user, profile } = useAuth();
  const [patientData, setPatientData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPatientData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await patientService.getProfile();
      if (data) setPatientData(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load your patient profile details. Please retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPatientData();
  }, [fetchPatientData]);

  const fullName =
    patientData?.fullName ||
    (patientData?.firstName ? `${patientData.firstName} ${patientData.lastName || ''}`.trim() : '') ||
    (profile?.firstName ? `${profile.firstName} ${profile.lastName || ''}`.trim() : '') ||
    user?.user_metadata?.full_name ||
    'Patient';

  const email = patientData?.email || user?.email || profile?.email || '—';
  const phone = patientData?.phoneNumber || profile?.phoneNumber || '—';
  const patientCode = patientData?.patientCode || 'PAT-PENDING';
  const bloodGroup = patientData?.bloodGroup || 'Not recorded';
  const dateOfBirth = patientData?.dateOfBirth || 'Not recorded';
  const gender = patientData?.gender || 'Not recorded';
  const emergencyName = patientData?.emergencyContactName || '—';
  const emergencyPhone = patientData?.emergencyContactPhone || '—';
  const address = patientData?.addressLine || '—';
  const allergies = patientData?.knownAllergies || 'None reported';

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <PageHeader
        eyebrow="Patient Identity"
        title="My Profile & Health Information"
        subtitle="Review your hospital demographic record, emergency contacts, and recorded allergy tags."
      />

      {loading ? (
        <LoadingSpinner message="Loading patient identity details..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchPatientData} />
      ) : (
        <>
          <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: '1.35rem' }}>
            {/* Identity Banner */}
            <div
              style={{
                padding: '1.5rem 1.75rem',
                backgroundColor: 'var(--navy-900)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div
                  style={{
                    width: '54px',
                    height: '54px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, var(--primary-600), var(--primary-500))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.3rem',
                    fontWeight: 800,
                    color: '#FFFFFF',
                    flexShrink: 0,
                  }}
                >
                  {fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: '#FFFFFF' }}>
                    {fullName}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        backgroundColor: 'rgba(20, 184, 166, 0.22)',
                        color: '#99F6E4',
                        padding: '0.16rem 0.55rem',
                        borderRadius: '4px',
                        fontFamily: 'monospace',
                      }}
                    >
                      ID: {patientCode}
                    </span>
                    <span style={{ fontSize: '0.82rem', color: '#CBD5E1' }}>Verified Patient Portal Account</span>
                  </div>
                </div>
              </div>

              <Link
                to={ROUTES.PATIENT_COMPLETE_PROFILE}
                state={{ patient: patientData, user }}
                className="btn btn-primary btn-sm"
              >
                Edit Profile Details →
              </Link>
            </div>

            {/* Demographic Details */}
            <div style={{ padding: '1.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.35rem' }}>
                <div>
                  <div className="form-label">Full Name</div>
                  <div style={{ fontWeight: 600, color: 'var(--navy-900)', marginTop: '0.2rem' }}>{fullName}</div>
                </div>
                <div>
                  <div className="form-label">Email Address</div>
                  <div style={{ fontWeight: 600, color: 'var(--navy-900)', marginTop: '0.2rem', wordBreak: 'break-word' }}>{email}</div>
                </div>
                <div>
                  <div className="form-label">Phone Number</div>
                  <div style={{ fontWeight: 600, color: 'var(--navy-900)', marginTop: '0.2rem' }}>{phone}</div>
                </div>
                <div>
                  <div className="form-label">Date of Birth</div>
                  <div style={{ fontWeight: 600, color: 'var(--navy-900)', marginTop: '0.2rem' }}>{dateOfBirth}</div>
                </div>
                <div>
                  <div className="form-label">Gender</div>
                  <div style={{ fontWeight: 600, color: 'var(--navy-900)', marginTop: '0.2rem' }}>{gender}</div>
                </div>
                <div>
                  <div className="form-label">Blood Group</div>
                  <div style={{ marginTop: '0.2rem' }}>
                    <span className="status-pill status-pill-danger" style={{ fontWeight: 700 }}>{bloodGroup}</span>
                  </div>
                </div>
                <div>
                  <div className="form-label">Emergency Contact</div>
                  <div style={{ fontWeight: 600, color: 'var(--navy-900)', marginTop: '0.2rem' }}>
                    {emergencyName}{emergencyPhone !== '—' ? ` (${emergencyPhone})` : ''}
                  </div>
                </div>
                <div>
                  <div className="form-label">Residential Address</div>
                  <div style={{ fontWeight: 600, color: 'var(--navy-900)', marginTop: '0.2rem' }}>{address}</div>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <div className="form-label">Known Allergies & Medical Alerts</div>
                  <div style={{ fontWeight: 600, color: 'var(--navy-900)', marginTop: '0.2rem' }}>{allergies}</div>
                </div>
              </div>
            </div>
          </div>

          <Card
            title="Walk-In Record Connection"
            subtitle="Have an earlier hospital visit registered at the front desk?"
            headerAction={<ShieldCheckIcon size={20} />}
          >
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1rem' }}>
              Your profile synchronizes automatically with upcoming consultations, prescriptions, and laboratory orders across MediSphere. If you registered previously at hospital reception as a walk-in patient, you can link that record here.
            </p>
            <Link to={ROUTES.PATIENT_LINK_WALKIN} className="btn btn-outline btn-sm">
              Link Existing Walk-In Patient Record →
            </Link>
          </Card>
        </>
      )}
    </div>
  );
};

export default PatientProfilePage;
