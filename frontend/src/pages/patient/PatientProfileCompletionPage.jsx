import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import { toLocalDateString } from '../../utils/formatters';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import ToastBanner from '../../components/common/ToastBanner';
import { patientService } from '../../services/patientService';
import LinkWalkInRecordForm from '../../components/patient/LinkWalkInRecordForm';

export const PatientProfileCompletionPage = () => {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('complete');

  const initialPatient = location.state?.patient || {};
  const initialUser = location.state?.user || user || {};
  const isGoogleAuth = initialUser?.app_metadata?.provider === 'google' || user?.app_metadata?.provider === 'google';

  const accountEmail = initialUser?.email || user?.email || profile?.email || '';
  const initialFirstName =
    initialPatient.firstName ||
    initialUser?.user_metadata?.given_name ||
    initialUser?.user_metadata?.first_name ||
    profile?.firstName ||
    '';
  const initialLastName =
    initialPatient.lastName ||
    initialUser?.user_metadata?.family_name ||
    initialUser?.user_metadata?.last_name ||
    profile?.lastName ||
    '';

  const [formData, setFormData] = useState({
    firstName: initialFirstName || '',
    lastName: initialLastName || '',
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

  // Preload current profile details when navigating directly to Edit Profile without router state
  useEffect(() => {
    if (location.state?.patient) return;
    let mounted = true;
    patientService
      .getProfile()
      .then((data) => {
        if (!mounted || !data) return;
        setFormData((prev) => ({
          firstName: data.firstName || prev.firstName,
          lastName: data.lastName || prev.lastName,
          phoneNumber: data.phoneNumber || prev.phoneNumber,
          dateOfBirth: data.dateOfBirth && data.dateOfBirth !== '2000-01-01' ? data.dateOfBirth : prev.dateOfBirth,
          gender: data.gender && data.gender !== 'Unspecified' ? data.gender : prev.gender,
          addressLine: data.addressLine || prev.addressLine,
          emergencyContactName: data.emergencyContactName || prev.emergencyContactName,
          emergencyContactPhone: data.emergencyContactPhone || prev.emergencyContactPhone,
          bloodGroup: data.bloodGroup || prev.bloodGroup,
          knownAllergies: data.knownAllergies || prev.knownAllergies,
        }));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [location.state]);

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

      await patientService.completeProfile(payload);
      if (refreshProfile) {
        await refreshProfile();
      }
      navigate(ROUTES.PATIENT_DASHBOARD, { replace: true });
    } catch (err) {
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
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      <PageHeader
        eyebrow="Patient Profile Setup"
        title="Patient Health & Emergency Profile"
        subtitle="Update your verified hospital demographics, residential address, and emergency contact details."
        badge={isGoogleAuth ? <span className="status-pill status-pill-success">Google Account Verified</span> : null}
        actions={
          <Link to="/patient/profile" className="btn btn-outline btn-sm">
            ← Back to Profile
          </Link>
        }
      />

      <Card>
        {accountEmail && (
          <div
            style={{
              backgroundColor: 'var(--bg-page)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                {isGoogleAuth ? 'Authenticated Google Account' : 'Authenticated Patient Account'}
              </div>
              <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--navy-900)' }}>{accountEmail}</div>
            </div>
            <span className="status-pill status-pill-teal">Verified Identity</span>
          </div>
        )}

        <div className="ms-tabs" role="tablist" style={{ marginBottom: '1.35rem', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'complete'}
            onClick={() => setMode('complete')}
            className={`ms-tab ${mode === 'complete' ? 'is-active' : ''}`.trim()}
            style={{ justifyContent: 'center' }}
          >
            Profile Details
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'link-walkin'}
            onClick={() => setMode('link-walkin')}
            className={`ms-tab ${mode === 'link-walkin' ? 'is-active' : ''}`.trim()}
            style={{ justifyContent: 'center' }}
          >
            Link Walk-In Record
          </button>
        </div>

        {mode === 'link-walkin' ? (
          <LinkWalkInRecordForm />
        ) : (
          <form onSubmit={handleSubmit}>
            <ToastBanner type="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />

            <div className="ms-form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="patient-first-name">First Name *</label>
                <input id="patient-first-name" name="firstName" type="text" className="form-input" placeholder="Jane" value={formData.firstName} onChange={handleChange} required />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="patient-last-name">Last Name *</label>
                <input id="patient-last-name" name="lastName" type="text" className="form-input" placeholder="Doe" value={formData.lastName} onChange={handleChange} required />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="patient-phone">Primary Phone Number *</label>
                <input id="patient-phone" name="phoneNumber" type="tel" className="form-input" placeholder="+91 98765 43210" value={formData.phoneNumber} onChange={handleChange} required />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="patient-dob">Date of Birth *</label>
                <input id="patient-dob" name="dateOfBirth" type="date" className="form-input" max={toLocalDateString()} value={formData.dateOfBirth} onChange={handleChange} required />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="patient-gender">Gender *</label>
                <select id="patient-gender" name="gender" className="form-select" value={formData.gender} onChange={handleChange} required>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="patient-blood-group">Blood Group (Optional)</label>
                <select id="patient-blood-group" name="bloodGroup" className="form-select" value={formData.bloodGroup} onChange={handleChange}>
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

            <div className="form-group">
              <label className="form-label" htmlFor="patient-address">Residential Address *</label>
              <input id="patient-address" name="addressLine" type="text" className="form-input" placeholder="Street, Apartment, City, State" value={formData.addressLine} onChange={handleChange} required />
            </div>

            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '0.85rem' }}>Emergency Contact Information</h3>
              <div className="ms-form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="patient-emergency-name">Emergency Contact Full Name *</label>
                  <input id="patient-emergency-name" name="emergencyContactName" type="text" className="form-input" placeholder="Relative / Guardian Name" value={formData.emergencyContactName} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="patient-emergency-phone">Emergency Contact Phone *</label>
                  <input id="patient-emergency-phone" name="emergencyContactPhone" type="tel" className="form-input" placeholder="+91 98765 00000" value={formData.emergencyContactPhone} onChange={handleChange} required />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="patient-allergies">Known Allergies / Medical Warnings (Optional)</label>
              <textarea id="patient-allergies" name="knownAllergies" className="form-textarea" rows={2} placeholder="Penicillin, Peanuts, Latex, or none..." value={formData.knownAllergies} onChange={handleChange} />
            </div>

            <Button type="submit" variant="primary" size="lg" loading={loading} style={{ width: '100%' }}>
              {loading ? 'Saving Patient Profile...' : 'Save & Continue to Patient Dashboard →'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
};

export default PatientProfileCompletionPage;
