import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import ToastBanner from '../../components/common/ToastBanner';
import { CheckCircleIcon, UsersIcon, AlertTriangleIcon } from '../../components/common/Icons';

const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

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

  useEffect(() => {
    const email = formData.email.trim();
    const phone = formData.phoneNumber.trim();

    if (phone.length >= 7 || (email.includes('@') && email.length >= 6)) {
      const timer = setTimeout(async () => {
        try {
          setCheckingDuplicates(true);
          const duplicates = await receptionistService.checkDuplicates(email, phone);
          setDuplicateWarning(Array.isArray(duplicates) ? duplicates : []);
        } catch {
          // keep form uninterrupted if duplicate pre-check fails
        } finally {
          setCheckingDuplicates(false);
        }
      }, 450);

      return () => clearTimeout(timer);
    }

    setDuplicateWarning([]);
    return undefined;
  }, [formData.email, formData.phoneNumber]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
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
      setErrorMessage(
        err.response?.data?.message || err.message || 'Failed to register patient. Please review the form inputs.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      <PageHeader
        title="Patient Intake & Registration"
        subtitle="Register walk-in or new patients with automatic unique EHR ID generation and duplicate protection."
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigate('/receptionist/patient-management')}>
            <UsersIcon size={15} />
            Patient Directory
          </Button>
        }
      />

      {registeredPatient ? (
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
              Patient Successfully Registered
            </h2>
            <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              A unique Electronic Health Record identifier has been created for this patient.
            </p>

            <div
              style={{
                display: 'inline-block',
                backgroundColor: '#FFFFFF',
                border: '1px dashed var(--primary-500)',
                borderRadius: 'var(--radius-lg)',
                padding: '1rem 2rem',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Assigned Patient ID
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 900, color: 'var(--primary-700)', letterSpacing: '0.04em' }}>
                {registeredPatient.patientCode}
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                {registeredPatient.fullName}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                {registeredPatient.phoneNumber} • {registeredPatient.gender} • {registeredPatient.bloodGroup || 'Blood group unset'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Button
                variant="primary"
                onClick={() =>
                  navigate(
                    `/receptionist/patient-allocation?patientId=${registeredPatient.id}&patientCode=${registeredPatient.patientCode}&patientName=${encodeURIComponent(registeredPatient.fullName)}`
                  )
                }
              >
                Proceed to Doctor Allocation
              </Button>
              <Button variant="secondary" onClick={handleReset}>
                Register Another Patient
              </Button>
              <Button variant="outline" onClick={() => navigate('/receptionist/patient-management')}>
                Open Patient Registry
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {errorMessage && (
            <ToastBanner
              type="error"
              title="Registration Error"
              message={errorMessage}
              onClose={() => setErrorMessage('')}
            />
          )}

          {duplicateWarning.length > 0 && (
            <div className="alert alert-warning" style={{ alignItems: 'flex-start' }}>
              <AlertTriangleIcon size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ flex: 1 }}>
                <strong>Possible existing patient match found:</strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.5rem' }}>
                  {duplicateWarning.map((dup) => (
                    <div
                      key={dup.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                        backgroundColor: 'rgba(255,255,255,0.75)',
                        padding: '0.45rem 0.75rem',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <span style={{ fontSize: '0.84rem' }}>
                        <strong>{dup.fullName}</strong> ({dup.patientCode}) • {dup.phoneNumber}
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          navigate(
                            `/receptionist/patient-allocation?patientId=${dup.id}&patientCode=${dup.patientCode}&patientName=${encodeURIComponent(dup.fullName)}`
                          )
                        }
                      >
                        Allocate Existing Patient
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <Card
            title="New Patient Intake Form"
            subtitle={checkingDuplicates ? 'Checking registry for duplicate records...' : 'Fields marked with * are required for clinical intake.'}
          >
            <form onSubmit={handleSubmit}>
              <fieldset disabled={loading} style={{ border: 'none', padding: 0, margin: 0 }}>
                <div className="ms-form-grid-2" style={{ marginBottom: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="reg-first-name" className="form-label">First Name *</label>
                    <input
                      id="reg-first-name"
                      name="firstName"
                      type="text"
                      className="form-input"
                      required
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="e.g. Ananya"
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="reg-last-name" className="form-label">Last Name *</label>
                    <input
                      id="reg-last-name"
                      name="lastName"
                      type="text"
                      className="form-input"
                      required
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="e.g. Sharma"
                    />
                  </div>
                </div>

                <div className="ms-form-grid-3" style={{ marginBottom: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="reg-dob" className="form-label">Date of Birth *</label>
                    <input
                      id="reg-dob"
                      name="dateOfBirth"
                      type="date"
                      className="form-input"
                      required
                      value={formData.dateOfBirth}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="reg-gender" className="form-label">Gender *</label>
                    <select
                      id="reg-gender"
                      name="gender"
                      className="form-select"
                      value={formData.gender}
                      onChange={handleChange}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="reg-blood" className="form-label">Blood Group</label>
                    <select
                      id="reg-blood"
                      name="bloodGroup"
                      className="form-select"
                      value={formData.bloodGroup}
                      onChange={handleChange}
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg || 'unset'} value={bg}>
                          {bg || 'Not Specified'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="ms-form-grid-2" style={{ marginBottom: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="reg-phone" className="form-label">Phone Number *</label>
                    <input
                      id="reg-phone"
                      name="phoneNumber"
                      type="tel"
                      className="form-input"
                      required
                      value={formData.phoneNumber}
                      onChange={handleChange}
                      placeholder="+91 9876543210"
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="reg-email" className="form-label">Email Address (Optional)</label>
                    <input
                      id="reg-email"
                      name="email"
                      type="email"
                      className="form-input"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="patient@example.com"
                    />
                  </div>
                </div>

                <div className="ms-form-grid-2" style={{ marginBottom: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="reg-ec-name" className="form-label">Emergency Contact Name</label>
                    <input
                      id="reg-ec-name"
                      name="emergencyContactName"
                      type="text"
                      className="form-input"
                      value={formData.emergencyContactName}
                      onChange={handleChange}
                      placeholder="Full name"
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="reg-ec-phone" className="form-label">Emergency Contact Phone</label>
                    <input
                      id="reg-ec-phone"
                      name="emergencyContactPhone"
                      type="tel"
                      className="form-input"
                      value={formData.emergencyContactPhone}
                      onChange={handleChange}
                      placeholder="+91 9876543211"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reg-address" className="form-label">Residential Address</label>
                  <input
                    id="reg-address"
                    name="addressLine"
                    type="text"
                    className="form-input"
                    value={formData.addressLine}
                    onChange={handleChange}
                    placeholder="Street, city, postal code"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="reg-allergies" className="form-label">Known Allergies / Critical Intake Alerts</label>
                  <textarea
                    id="reg-allergies"
                    name="knownAllergies"
                    rows="2"
                    className="form-textarea"
                    value={formData.knownAllergies}
                    onChange={handleChange}
                    placeholder="e.g. Penicillin, Peanuts, Latex (leave blank if none reported)"
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.25rem' }}>
                  <Button type="button" variant="outline" onClick={handleReset} disabled={loading}>
                    Reset Form
                  </Button>
                  <Button type="submit" variant="primary" loading={loading}>
                    Register Patient & Generate ID
                  </Button>
                </div>
              </fieldset>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default PatientRegistrationPage;
