import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import Button from '../common/Button';
import { patientService } from '../../services/patientService';

/**
 * Reusable verification form allowing an authenticated patient to claim
 * their pre-existing hospital walk-in record (and preserve prior history).
 */
export const LinkWalkInRecordForm = ({ onSuccess }) => {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    patientCode: '',
    lastName: profile?.lastName || user?.user_metadata?.family_name || user?.user_metadata?.last_name || '',
    phoneNumber: profile?.phoneNumber || '',
    dateOfBirth: '',
  });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const payload = {
        patientCode: formData.patientCode.trim().toUpperCase(),
        lastName: formData.lastName.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        dateOfBirth: formData.dateOfBirth,
      };
      const linked = await patientService.linkWalkInPatient(payload);
      if (refreshProfile) {
        await refreshProfile();
      }
      setSuccessMessage(
        `Walk-in patient record ${linked?.patientCode || payload.patientCode} verified and linked to your account.`
      );
      if (onSuccess) {
        onSuccess(linked);
      } else {
        navigate(ROUTES.PATIENT_DASHBOARD, { replace: true });
      }
    } catch (err) {
      console.error('[MediSphere] Walk-in linking error:', err);
      const status = err.response?.status;
      if (status === 429) {
        setErrorMessage(
          err.response?.data?.message ||
            'Too many verification attempts. Please wait 15 minutes before trying again.'
        );
      } else {
        setErrorMessage(
          err.response?.data?.message ||
            err.message ||
            'Unable to verify your walk-in hospital record. Please check all details and try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div
        style={{
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '8px',
          padding: '0.85rem 1rem',
          marginBottom: '1.25rem',
          fontSize: '0.85rem',
          color: '#1e40af',
          lineHeight: 1.5,
        }}
      >
        If a receptionist previously registered you at the hospital desk, enter your Patient ID code and demographic
        verification details below. Your previous appointments, consultations, prescriptions, and lab reports will be
        preserved on your account.
      </div>

      {errorMessage && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
          <div>{errorMessage}</div>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          style={{
            marginBottom: '1.25rem',
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            backgroundColor: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          {successMessage}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          marginBottom: '1rem',
        }}
      >
        <div className="form-group">
          <label className="form-label" htmlFor="walkin-patient-code">
            Hospital Patient Code *
          </label>
          <input
            id="walkin-patient-code"
            name="patientCode"
            type="text"
            className="form-input"
            placeholder="PAT-00123"
            value={formData.patientCode}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="walkin-last-name">
            Registered Last Name *
          </label>
          <input
            id="walkin-last-name"
            name="lastName"
            type="text"
            className="form-input"
            placeholder="Kapoor"
            value={formData.lastName}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div className="form-group">
          <label className="form-label" htmlFor="walkin-phone">
            Registered Phone Number *
          </label>
          <input
            id="walkin-phone"
            name="phoneNumber"
            type="tel"
            className="form-input"
            placeholder="+91 9811112222"
            value={formData.phoneNumber}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="walkin-dob">
            Date of Birth *
          </label>
          <input
            id="walkin-dob"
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

      <Button
        type="submit"
        variant="primary"
        disabled={loading}
        style={{ width: '100%', padding: '0.85rem', fontSize: '1rem', fontWeight: 700 }}
      >
        {loading ? (
          <>
            <span className="btn-spinner" />
            <span>Verifying &amp; Linking Walk-In Record...</span>
          </>
        ) : (
          'Verify & Link My Walk-In Record'
        )}
      </Button>
    </form>
  );
};

export default LinkWalkInRecordForm;

