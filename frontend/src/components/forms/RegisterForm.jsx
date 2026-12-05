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
        // Logged in immediately
        navigate(ROUTES.PATIENT_DASHBOARD);
        return;
      }

      // Check if immediate login succeeds (e.g. if Supabase has auto-confirm enabled)
      try {
        const loginAttempt = await login(email, formData.password);
        if (loginAttempt?.session) {
          navigate(ROUTES.PATIENT_DASHBOARD);
          return;
        }
      } catch (_) {
        // Requires email verification
      }

      setSuccessMessage(`Account registered for ${email}! A verification email has been dispatched by Supabase.`);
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
    setResendStatus('Resending confirmation email...');
    try {
      await resendConfirmationEmail(formData.email.trim());
      setResendStatus('Verification email resent! Please check your Inbox and Spam/Junk folder.');
    } catch (err) {
      setResendStatus('Notice: ' + (err.message || 'Could not send verification email.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="card">
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>Create Account</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
        Register for the MediSphere Patient Portal
      </p>

      {/* Role Notice */}
      <div style={{
        backgroundColor: 'var(--bg-subtle, #f8fafc)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-md, 8px)',
        padding: '0.65rem 0.85rem',
        fontSize: '0.8rem',
        color: 'var(--text-secondary)',
        marginBottom: '1.25rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem'
      }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <span>
          Public registration registers a <strong>Patient</strong> profile. Are you a Receptionist?{' '}
          <Link to={ROUTES.RECEPTIONIST_LOGIN} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
            Register or Sign in as Receptionist →
          </Link>
        </span>
      </div>

      {errorMessage && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div>{errorMessage}</div>
        </div>
      )}

      {/* Success and Email Verification Troubleshooting Box */}
      {showTroubleshooting && (
        <div style={{
          backgroundColor: '#f0fdf4',
          border: '1px solid #86efac',
          borderRadius: '8px',
          padding: '1rem',
          marginBottom: '1.25rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#166534', fontWeight: 700, fontSize: '0.9rem' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <span>{successMessage}</span>
          </div>

          <div style={{
            marginTop: '0.75rem',
            paddingTop: '0.75rem',
            borderTop: '1px solid #bbf7d0',
            fontSize: '0.825rem',
            color: '#15803d',
            lineHeight: 1.5
          }}>
            <strong>Haven't received the verification email?</strong>
            <ul style={{ margin: '0.35rem 0 0.75rem 1.25rem', padding: 0 }}>
              <li>
                <strong>Check Spam / Junk Folder:</strong> Supabase automated emails (from <code>noreply@mail.app.supabase.io</code>) are frequently filtered into Spam.
              </li>
              <li>
                <strong>Fictional Email Domain:</strong> If you used <code>@medisphere.com</code>, fictional domains cannot receive real mail. Please sign up with a real email (e.g. Gmail/Yahoo).
              </li>
              <li>
                <strong>Instant Google Verification:</strong> You can sign in instantly with Google below without waiting for an email.
              </li>
              <li>
                <strong>Supabase Project Setting:</strong> To disable email confirmation entirely, go to your <em>Supabase Dashboard → Authentication → Providers → Email</em> and toggle OFF <em>Confirm email</em>.
              </li>
            </ul>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Button
                type="button"
                variant="secondary"
                size="small"
                onClick={handleResend}
                disabled={resending}
              >
                {resending ? 'Sending...' : 'Resend Verification Email'}
              </Button>
              <Button
                type="button"
                variant="primary"
                size="small"
                onClick={() => navigate(ROUTES.PATIENT_LOGIN)}
              >
                Go to Patient Sign In
              </Button>
            </div>

            {resendStatus && (
              <div style={{ marginTop: '0.5rem', fontSize: '0.775rem', fontWeight: 600, color: '#0f766e' }}>
                {resendStatus}
              </div>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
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

        <Button
          type="submit"
          variant="primary"
          disabled={loading}
          style={{ width: '100%', marginTop: '0.5rem' }}
        >
          {loading ? (
            <>
              <span className="btn-spinner" />
              <span>Creating Account...</span>
            </>
          ) : (
            'Create MediSphere Account'
          )}
        </Button>
      </form>

      {/* Google OAuth Option for Patients */}
      <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          margin: '1rem 0',
          color: 'var(--text-muted, #94a3b8)',
          fontSize: '0.8rem'
        }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
          <span>OR INSTANT SIGNUP</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={() => loginWithGoogle()}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            padding: '0.65rem'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
            />
          </svg>
          <span>Continue with Google (Instant Verification)</span>
        </Button>
      </div>

      <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
        Already have an account?{' '}
        <Link to={ROUTES.LOGIN} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
          Sign In
        </Link>
      </div>
    </div>
  );
};

export default RegisterForm;
