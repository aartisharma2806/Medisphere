import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import { patientService } from '../../services/patientService';
import LinkWalkInRecordForm from '../../components/patient/LinkWalkInRecordForm';

export const PatientProfileCompletionPage = () => {
  const { user, profile, setProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('complete');

  const initialPatient = location.state?.patient || {};
  const initialUser = location.state?.user || user || {};

  const googleEmail = initialUser?.email || user?.email || profile?.email || '';
  const googleFirstName = initialUser?.user_metadata?.given_name ||
    initialUser?.user_metadata?.first_name ||
    initialPatient.firstName ||
    profile?.firstName ||
    '';
  const googleLastName = initialUser?.user_metadata?.family_name ||
    initialUser?.user_metadata?.last_name ||
    initialPatient.lastName ||
    profile?.lastName ||
    '';

  const [formData, setFormData] = useState({
    firstName: googleFirstName || '',
    lastName: googleLastName || '',
    phoneNumber: initialPatient.phoneNumber || profile?.phoneNumber || '',
    dateOfBirth: initialPatient.dateOfBirth && initialPatient.dateOfBirth !== '2000-01-01' ? initialPatient.dateOfBirth : '',
    gender: initialPatient.gender && initialPatient.gender !== 'Unspecified' ? initialPatient.gender : 'Male',
    addressLine: initialPatient.addressLine || '',
    emergencyContactName: initialPatient.emergencyContactName || '',
    emergencyContactPhone: initialPatient.emergencyContactPhone || '',
    bloodGroup: initialPatient.bloodGroup || '',
    knownAllergies: initialPatient.knownAllergies || '',
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Sync state if async user profile arrives
  useEffect(() => {
    if (!formData.firstName && googleFirstName) {
      setFormData((prev) => ({ ...prev, firstName: googleFirstName }));
    }
    if (!formData.lastName && googleLastName) {
      setFormData((prev) => ({ ...prev, lastName: googleLastName }));
    }
  }, [googleFirstName, googleLastName]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        addressLine: formData.addressLine.trim(),
        emergencyContactName: formData.emergencyContactName.trim(),
        emergencyContactPhone: formData.emergencyContactPhone.trim(),
        bloodGroup: formData.bloodGroup || null,
        knownAllergies: formData.knownAllergies.trim() || null,
      };

      const updatedPatient = await patientService.completeProfile(payload);
      if (refreshProfile) {
        await refreshProfile();
      }

      navigate(ROUTES.PATIENT_DASHBOARD, { replace: true });
    } catch (err) {
      console.error('[MediSphere] Profile completion error:', err);
      setErrorMessage(
        err.response?.data?.message ||
        err.message ||
        'Failed to save patient profile. Please verify the required fields.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '680px', margin: '2rem auto', padding: '0 1rem' }}>
      <div className="card" style={{ padding: '2rem' }}>
        {/* Header with verified Google Badge */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.35rem 0.85rem',
            borderRadius: '9999px',
            backgroundColor: '#ecfdf5',
            color: '#065f46',
            fontSize: '0.85rem',
            fontWeight: 700,
            marginBottom: '0.75rem'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <span>Google Account Verified</span>
          </div>

          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
            Complete Your Patient Health Profile
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.4rem', lineHeight: 1.5 }}>
            To securely prepare your electronic health records, emergency clearance, and doctor consultations,
            please complete your essential demographic details.
          </p>
        </div>

        {/* Verified Account Banner (No Password Needed) */}
        <div style={{
          backgroundColor: '#f8fafc',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '0.9rem 1.1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '0.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid #e2e8f0'
            }}>
              <svg width="20" height="20" viewBox="0 0 18 18">
                <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.616z"/>
                <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
                <path fill="#FBBC05" d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z"/>
                <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z"/>
              </svg>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>AUTHENTICATED GOOGLE ACCOUNT</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>{googleEmail}</div>
            </div>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 700, backgroundColor: '#ecfdf5', padding: '0.2rem 0.6rem', borderRadius: '4px' }}>
            Password Not Required
          </span>
        </div>

        {/* Mode Switcher: New Profile vs Link Existing Walk-In Record */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.5rem',
            padding: '0.3rem',
            backgroundColor: '#f1f5f9',
            borderRadius: '10px',
            marginBottom: '1.5rem',
          }}
        >
          <button
            type="button"
            onClick={() => setMode('complete')}
            style={{
              padding: '0.6rem 0.75rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 700,
              backgroundColor: mode === 'complete' ? '#ffffff' : 'transparent',
              color: mode === 'complete' ? '#0f172a' : '#64748b',
              boxShadow: mode === 'complete' ? '0 1px 3px rgba(0, 0, 0, 0.08)' : 'none',
            }}
          >
            New Patient Registration
          </button>
          <button
            type="button"
            onClick={() => setMode('link-walkin')}
            style={{
              padding: '0.6rem 0.75rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 700,
              backgroundColor: mode === 'link-walkin' ? '#ffffff' : 'transparent',
              color: mode === 'link-walkin' ? '#0d9488' : '#64748b',
              boxShadow: mode === 'link-walkin' ? '0 1px 3px rgba(0, 0, 0, 0.08)' : 'none',
            }}
          >
            Link Existing Walk-In Record
          </button>
        </div>

        {mode === 'link-walkin' ? (
          <LinkWalkInRecordForm />
        ) : (
        <>
        {errorMessage && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <div>{errorMessage}</div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Identity & Contact Section */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="patient-first-name">First Name *</label>
              <input
                id="patient-first-name"
                name="firstName"
                type="text"
                className="form-input"
                placeholder="Jane"
                value={formData.firstName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="patient-last-name">Last Name *</label>
              <input
                id="patient-last-name"
                name="lastName"
                type="text"
                className="form-input"
                placeholder="Doe"
                value={formData.lastName}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="patient-phone">Primary Phone Number *</label>
              <input
                id="patient-phone"
                name="phoneNumber"
                type="tel"
                className="form-input"
                placeholder="+1 (555) 000-0000"
                value={formData.phoneNumber}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="patient-dob">Date of Birth *</label>
              <input
                id="patient-dob"
                name="dateOfBirth"
                type="date"
                className="form-input"
                max={new Date().toISOString().split('T')[0]}
                value={formData.dateOfBirth}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="patient-gender">Gender *</label>
              <select
                id="patient-gender"
                name="gender"
                className="form-input"
                value={formData.gender}
                onChange={handleChange}
                required
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="patient-blood-group">Blood Group (Optional)</label>
              <select
                id="patient-blood-group"
                name="bloodGroup"
                className="form-input"
                value={formData.bloodGroup}
                onChange={handleChange}
              >
                <option value="">Select blood group (if known)</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>
          </div>

          {/* Residential Address */}
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label" htmlFor="patient-address">Residential Address *</label>
            <input
              id="patient-address"
              name="addressLine"
              type="text"
              className="form-input"
              placeholder="123 Hospital Blvd, Apt 4B, City, State"
              value={formData.addressLine}
              onChange={handleChange}
              required
            />
          </div>

          {/* Emergency Contact */}
          <div style={{
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-color)',
            marginBottom: '1rem'
          }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 0.75rem 0', color: 'var(--text-main)' }}>
              Emergency Contact Information
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="patient-emergency-name">Emergency Contact Full Name *</label>
                <input
                  id="patient-emergency-name"
                  name="emergencyContactName"
                  type="text"
                  className="form-input"
                  placeholder="Relative / Guardian Name"
                  value={formData.emergencyContactName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="patient-emergency-phone">Emergency Contact Phone Number *</label>
                <input
                  id="patient-emergency-phone"
                  name="emergencyContactPhone"
                  type="tel"
                  className="form-input"
                  placeholder="+1 (555) 123-4567"
                  value={formData.emergencyContactPhone}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Known Allergies */}
          <div className="form-group" style={{ marginBottom: '1.75rem' }}>
            <label className="form-label" htmlFor="patient-allergies">Known Allergies / Medical Notes (Optional)</label>
            <textarea
              id="patient-allergies"
              name="knownAllergies"
              className="form-input"
              rows="2"
              placeholder="Penicillin, Peanuts, Latex, or none..."
              value={formData.knownAllergies}
              onChange={handleChange}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            style={{ width: '100%', padding: '0.85rem', fontSize: '1rem', fontWeight: 700 }}
          >
            {loading ? (
              <>
                <span className="btn-spinner" />
                <span>Saving Patient Profile...</span>
              </>
            ) : (
              'Save & Continue to Patient Dashboard →'
            )}
          </Button>
        </form>
        </>
        )}
      </div>
    </div>
  );
};

export default PatientProfileCompletionPage;
