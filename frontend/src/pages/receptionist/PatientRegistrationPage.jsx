import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import receptionistService from '../../services/receptionistService';

export const PatientRegistrationPage = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: 'Male',
    phoneNumber: '',
    email: '',
    bloodGroup: '',
    addressLine: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    knownAllergies: '',
  });

  const [loading, setLoading] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState([]);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [registeredPatient, setRegisteredPatient] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Debounced duplicate check on email or phone
  useEffect(() => {
    const email = formData.email.trim();
    const phone = formData.phoneNumber.trim();

    if ((phone.length >= 7) || (email.includes('@') && email.length >= 6)) {
      const timer = setTimeout(async () => {
        try {
          setCheckingDuplicates(true);
          const duplicates = await receptionistService.checkDuplicates(email, phone);
          setDuplicateWarning(duplicates);
        } catch (err) {
          console.warn('Duplicate check warning:', err);
        } finally {
          setCheckingDuplicates(false);
        }
      }, 500);

      return () => clearTimeout(timer);
    } else {
      setDuplicateWarning([]);
    }
  }, [formData.email, formData.phoneNumber]);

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
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        phoneNumber: formData.phoneNumber.trim(),
        email: formData.email.trim() || null,
        bloodGroup: formData.bloodGroup || null,
        addressLine: formData.addressLine.trim() || null,
        emergencyContactName: formData.emergencyContactName.trim() || null,
        emergencyContactPhone: formData.emergencyContactPhone.trim() || null,
        knownAllergies: formData.knownAllergies.trim() || null,
      };

      const result = await receptionistService.registerPatient(payload);
      setRegisteredPatient(result);
    } catch (err) {
      console.error('[MediSphere] Patient registration failed:', err);
      setErrorMessage(err.response?.data?.message || err.message || 'Failed to register patient. Please check the form.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setRegisteredPatient(null);
    setFormData({
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: 'Male',
      phoneNumber: '',
      email: '',
      bloodGroup: '',
      addressLine: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      knownAllergies: '',
    });
    setDuplicateWarning([]);
    setErrorMessage('');
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <Link to="/receptionist/dashboard" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Reception Desk
            </Link>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>/</span>
            <span style={{ color: 'var(--primary-600)', fontSize: '0.85rem', fontWeight: 600 }}>New Intake</span>
          </div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, margin: 0 }}>Patient Intake & Registration</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', fontSize: '0.925rem' }}>
            Register new hospital patient records with automated unique ID assignment and duplicate detection.
          </p>
        </div>

        <Button variant="outline" onClick={() => navigate('/receptionist/patient-management')}>
          View Patient Registry →
        </Button>
      </div>

      {/* Success Registration Screen */}
      {registeredPatient && (
        <Card style={{ marginBottom: '2rem', border: '2px solid var(--primary-500)', backgroundColor: '#f0fdfa' }}>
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
              Patient Successfully Registered!
            </h2>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 1.25rem' }}>
              A unique Electronic Health Record (EHR) identifier has been automatically assigned.
            </p>

            <div style={{
              display: 'inline-block',
              backgroundColor: 'var(--bg-surface)',
              border: '2px dashed var(--primary-500)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem 2rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Assigned Patient ID
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--primary-700)', letterSpacing: '0.05em' }}>
                {registeredPatient.patientCode}
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '0.25rem' }}>
                {registeredPatient.fullName}
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {registeredPatient.phoneNumber} • {registeredPatient.gender} • {registeredPatient.bloodGroup || 'Blood group not set'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <Button
                variant="primary"
                onClick={() => navigate(`/receptionist/patient-allocation?patientId=${registeredPatient.id}&patientCode=${registeredPatient.patientCode}&patientName=${encodeURIComponent(registeredPatient.fullName)}`)}
                style={{ padding: '0.75rem 1.75rem', fontWeight: 700 }}
              >
                Proceed to Doctor Allocation →
              </Button>
              <Button variant="secondary" onClick={handleReset}>
                + Register Another Patient
              </Button>
              <Button variant="outline" onClick={() => navigate('/receptionist/patient-management')}>
                Patient Registry
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Main Registration Form */}
      {!registeredPatient && (
        <form onSubmit={handleSubmit}>
          {/* Error Notice */}
          {errorMessage && (
            <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <div>{errorMessage}</div>
            </div>
          )}

          {/* Duplicate Detection Warning Banner */}
          {duplicateWarning.length > 0 && (
            <div className="alert alert-warning" style={{ marginBottom: '1.5rem', backgroundColor: '#fffbeb', border: '1px solid #fde68a' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" style={{ flexShrink: 0, marginTop: '2px' }}>
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <div style={{ flex: 1 }}>
                  <strong style={{ color: '#92400e', fontSize: '0.95rem' }}>Potential Existing Record Detected!</strong>
                  <p style={{ margin: '0.25rem 0 0.5rem', fontSize: '0.85rem', color: '#78350f' }}>
                    A patient with matching contact information is already in the database. Please verify to avoid duplicates:
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {duplicateWarning.map((dup) => (
                      <div key={dup.id} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        backgroundColor: '#ffffff',
                        padding: '0.5rem 0.75rem',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid #fef3c7',
                        fontSize: '0.85rem'
                      }}>
                        <div>
                          <strong>{dup.fullName}</strong> ({dup.patientCode}) • Phone: {dup.phoneNumber}
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/receptionist/patient-allocation?patientId=${dup.id}&patientCode=${dup.patientCode}&patientName=${encodeURIComponent(dup.fullName)}`)}
                        >
                          Select Existing →
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Section 1: Demographics */}
            <Card title="1. Personal Demographics">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="firstName">First Name *</label>
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Rahul"
                    value={formData.firstName}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="lastName">Last Name *</label>
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Verma"
                    value={formData.lastName}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="dateOfBirth">Date of Birth *</label>
                  <input
                    id="dateOfBirth"
                    name="dateOfBirth"
                    type="date"
                    className="form-input"
                    max={new Date().toISOString().split('T')[0]}
                    value={formData.dateOfBirth}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="gender">Gender *</label>
                  <select
                    id="gender"
                    name="gender"
                    className="form-input"
                    value={formData.gender}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="bloodGroup">Blood Group</label>
                  <select
                    id="bloodGroup"
                    name="bloodGroup"
                    className="form-input"
                    value={formData.bloodGroup}
                    onChange={handleChange}
                    disabled={loading}
                  >
                    <option value="">Select blood group (optional)</option>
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
            </Card>

            {/* Section 2: Contact Information */}
            <Card title="2. Contact Details & Duplicate Check">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="phoneNumber">Primary Phone Number *</label>
                  <input
                    id="phoneNumber"
                    name="phoneNumber"
                    type="tel"
                    className="form-input"
                    placeholder="e.g. 9876543210"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                    {checkingDuplicates ? 'Checking duplicate records...' : 'Used to prevent duplicate registrations'}
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="email">Email Address</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className="form-input"
                    placeholder="e.g. rahul.verma@example.com (optional)"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={loading}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                    Optional for walk-in patients without online portal
                  </span>
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label" htmlFor="addressLine">Residential Address</label>
                  <textarea
                    id="addressLine"
                    name="addressLine"
                    className="form-input"
                    rows="2"
                    placeholder="e.g. 42 Park Avenue, Sector 15, New Delhi"
                    value={formData.addressLine}
                    onChange={handleChange}
                    disabled={loading}
                  />
                </div>
              </div>
            </Card>

            {/* Section 3: Emergency & Medical Alerts */}
            <Card title="3. Emergency Contact & Known Allergies">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="emergencyContactName">Emergency Contact Name</label>
                  <input
                    id="emergencyContactName"
                    name="emergencyContactName"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Sunita Verma (Spouse / Guardian)"
                    value={formData.emergencyContactName}
                    onChange={handleChange}
                    disabled={loading}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="emergencyContactPhone">Emergency Contact Phone</label>
                  <input
                    id="emergencyContactPhone"
                    name="emergencyContactPhone"
                    type="tel"
                    className="form-input"
                    placeholder="e.g. 9811223344"
                    value={formData.emergencyContactPhone}
                    onChange={handleChange}
                    disabled={loading}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label" htmlFor="knownAllergies">Known Allergies / Medical Cautions</label>
                  <textarea
                    id="knownAllergies"
                    name="knownAllergies"
                    className="form-input"
                    rows="2"
                    placeholder="e.g. Penicillin, Sulfa drugs, Peanuts (optional)"
                    value={formData.knownAllergies}
                    onChange={handleChange}
                    disabled={loading}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                    Note: Clinical diagnoses and prescriptions can only be created by licensed Doctors.
                  </span>
                </div>
              </div>
            </Card>

            {/* Action Bar */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '0.5rem' }}>
              <Button type="button" variant="outline" onClick={handleReset} disabled={loading}>
                Clear Form
              </Button>
              <Button type="submit" variant="primary" disabled={loading} style={{ padding: '0.75rem 2rem', fontWeight: 700 }}>
                {loading ? 'Creating Patient EHR...' : 'Register Patient & Generate ID'}
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default PatientRegistrationPage;
