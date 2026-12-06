import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import Button from '../common/Button';
import PasswordInput from '../common/PasswordInput';

export const RegisterForm = () => {
  const { register, login, resendConfirmationEmail, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showTroubleshooting, setShowTroubleshooting] = useState(false);
  const [resendStatus, setResendStatus] = useState('');
  const [resending, setResending] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setShowTroubleshooting(false);
    setResendStatus('');

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify your entries.');
      return;
    }

    if (formData.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    try {
      const email = formData.email.trim();
      const data = await register(email, formData.password, {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
      });

      if (data?.session) {
        navigate(ROUTES.PATIENT_DASHBOARD);
        return;
      }

      try {
        const loginAttempt = await login(email, formData.password);
        if (loginAttempt?.session) {
          navigate(ROUTES.PATIENT_DASHBOARD);
          return;
        }
      } catch (_) {
        // Requires email verification
      }

      setSuccessMessage(`Account registered for ${email}. Please check your inbox for the verification link.`);
      setShowTroubleshooting(true);
    } catch (err) {
      const msg = err.message || '';
      if (msg.toLowerCase().includes('already registered')) {
        setErrorMessage('An account with this email address already exists. Please sign in instead.');
      } else {
        setErrorMessage(msg || 'Registration failed. Please check your information and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!formData.email) return;
    setResending(true);
    setResendStatus('Resending verification email...');
    try {
      await resendConfirmationEmail(formData.email.trim());
      setResendStatus('Verification email resent! Please check your Inbox and Spam/Junk folder.');
    } catch (err) {
      setResendStatus(err.message || 'Could not send verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="card">
      <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
        <span className="badge badge-patient" style={{ marginBottom: '0.65rem' }}>Patient Registration</span>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>Create Account</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0 }}>
          Register for the MediSphere Patient Health Portal
        </p>
      </div>

      {/* Role Notice */}
      <div className="alert alert-info" style={{ fontSize: '0.82rem' }}>
        <div className="alert-content" style={{ flexDirection: 'column', gap: '0.2rem' }}>
          <span>
            Self-registration creates a <strong>Patient</strong> portal account.
          </span>
          <span>
            Hospital staff member?{' '}
            <Link to={ROUTES.STAFF_LOGIN} style={{ fontWeight: 600 }}>
              Sign in via Staff Portal →
            </Link>
          </span>
        </div>
      </div>

      {errorMessage && (
        <div className="alert alert-error" role="alert">
          <div className="alert-content">{errorMessage}</div>
        </div>
      )}

      {showTroubleshooting && (
        <div className="alert alert-success" role="status" style={{ flexDirection: 'column', gap: '0.65rem' }}>
          <div style={{ fontWeight: 700 }}>{successMessage}</div>
          <div style={{ fontSize: '0.82rem', lineHeight: 1.5 }}>
            <strong>Did not receive the email?</strong> Check your Spam or Junk folder, ensure you signed up with an active email address, or sign in instantly with Google below.
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button type="button" variant="secondary" size="sm" onClick={handleResend} loading={resending}>
              {resending ? 'Sending...' : 'Resend Verification Email'}
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={() => navigate(ROUTES.PATIENT_LOGIN)}>
              Go to Patient Sign In
            </Button>
          </div>
          {resendStatus && (
            <div style={{ fontSize: '0.78rem', fontWeight: 600 }}>{resendStatus}</div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="ms-form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="register-first-name">First Name</label>
            <input
              id="register-first-name"
              name="firstName"
              type="text"
              className="form-input"
              placeholder="Jane"
              value={formData.firstName}
              onChange={handleChange}
              required
              autoComplete="given-name"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-last-name">Last Name</label>
            <input
              id="register-last-name"
              name="lastName"
              type="text"
              className="form-input"
              placeholder="Doe"
              value={formData.lastName}
              onChange={handleChange}
              required
              autoComplete="family-name"
              disabled={loading}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="register-email">Email Address</label>
          <input
            id="register-email"
            name="email"
            type="email"
            className="form-input"
            placeholder="janedoe@example.com"
            value={formData.email}
            onChange={handleChange}
            required
            autoComplete="email"
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="register-password">Password</label>
          <PasswordInput
            id="register-password"
            name="password"
            placeholder="At least 6 characters"
            value={formData.password}
            onChange={handleChange}
            required
            autoComplete="new-password"
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="register-confirm-password">Confirm Password</label>
          <PasswordInput
            id="register-confirm-password"
            name="confirmPassword"
            placeholder="Repeat password"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
            autoComplete="new-password"
            disabled={loading}
          />
        </div>

        <Button type="submit" variant="primary" size="lg" loading={loading} style={{ width: '100%', marginTop: '0.25rem' }}>
          {loading ? 'Creating Account...' : 'Create MediSphere Account'}
        </Button>
      </form>

      {/* Google OAuth Option for Patients */}
      <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            margin: '1rem 0',
            color: 'var(--text-muted)',
            fontSize: '0.78rem',
            fontWeight: 600,
          }}
        >
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
          <span>OR INSTANT SIGNUP</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
        </div>

        <Button
          type="button"
          variant="google"
          onClick={() => loginWithGoogle()}
          style={{ padding: '0.7rem' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" />
            <path fill="#FBBC05" d="M3.964 10.71c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V3.01H1.25A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.25 5.42l2.714-2.13z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l2.714 2.13c.95-2.83 3.6-4.96 6.72-4.96z" />
          </svg>
          Continue with Google
        </Button>
      </div>

      <div style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
        Already have an account?{' '}
        <Link to={ROUTES.PATIENT_LOGIN} style={{ fontWeight: 600 }}>
          Sign In
        </Link>
      </div>
    </div>
  );
};

export default RegisterForm;
