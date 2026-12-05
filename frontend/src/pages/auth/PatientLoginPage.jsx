import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_DEFAULT_REDIRECTS, ROUTES, USER_ROLES } from '../../utils/constants';
import Button from '../../components/common/Button';
import PasswordInput from '../../components/common/PasswordInput';
import { authService } from '../../services/authService';
import DemoCredentialsBox from '../../components/forms/DemoCredentialsBox';

export const PatientLoginPage = () => {
  const { login, loginWithGoogle, oauthError, setOauthError, logout, applyAuthenticatedSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [oauthNotice, setOauthNotice] = useState('');

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const errDesc = searchParams.get('error_description') || searchParams.get('error');
    if (searchParams.get('sessionExpired') === 'true') {
      setErrorMessage('Your session has expired. Please sign in again.');
    } else if (errDesc) {
      setErrorMessage(decodeURIComponent(errDesc.replace(/\+/g, ' ')));
    } else if (oauthError) {
      setErrorMessage(oauthError);
    }
  }, [oauthError, location.search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setOauthNotice('');
    setLoading(true);

    try {
      const authData = await login(email.trim(), password);
      const token = authData?.session?.access_token;
      const profile = await authService.fetchCurrentUserProfile(token);

      if (profile && profile.isActive === false) {
        await logout();
        setErrorMessage('Your account has been deactivated. Please contact hospital administration.');
        return;
      }

      if (profile && profile.role && profile.role !== USER_ROLES.PATIENT && profile.role !== USER_ROLES.ADMIN) {
        await logout();
        setErrorMessage(`Access denied. Your account has the role '${profile.role}'. Please sign in through your designated staff workspace.`);
        return;
      }

      applyAuthenticatedSession(profile, authData?.session);

      const searchParams = new URLSearchParams(location.search);
      const returnUrl = searchParams.get('returnUrl') || location.state?.from?.pathname;

      if (returnUrl && returnUrl.startsWith('/patient')) {
        navigate(decodeURIComponent(returnUrl), { replace: true });
      } else {
        navigate(ROUTES.PATIENT_DASHBOARD, { replace: true });
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || '';
      if (msg.toLowerCase().includes('invalid api key')) {
        setErrorMessage('Invalid Supabase API Key: The VITE_SUPABASE_ANON_KEY in frontend/.env is invalid. Please copy your project\'s "anon public" key (starts with eyJ...) from Supabase Dashboard → Settings → API.');
      } else if (msg.toLowerCase().includes('invalid login credentials')) {
        setErrorMessage('Invalid email address or password. Please verify and try again.');
      } else if (msg.toLowerCase().includes('email not confirmed')) {
        setErrorMessage('Your email address has not been verified yet. Please check your inbox.');
      } else {
        setErrorMessage(msg || 'Failed to sign in. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setOauthNotice('');
    setGoogleLoading(true);

    try {
      await loginWithGoogle();
    } catch (err) {
      const msg = err.message || '';
      if (
        msg.toLowerCase().includes('provider is not enabled') ||
        msg.toLowerCase().includes('unsupported provider') ||
        msg.toLowerCase().includes('validation_failed') ||
        msg.toLowerCase().includes('bad request')
      ) {
        setOauthNotice(
          'Google OAuth 2.0 is not yet enabled in your Supabase project. ' +
          'To enable it, please register credentials in Google Cloud Console and paste the Client ID and Secret in ' +
          'Supabase Dashboard → Authentication → Providers → Google.'
        );
      } else {
        setErrorMessage(msg || 'Google authentication could not be completed.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: '440px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.25rem 0.75rem',
          borderRadius: '9999px',
          backgroundColor: 'var(--primary-100)',
          color: 'var(--primary-700)',
          fontSize: '0.8rem',
          fontWeight: 700,
          marginBottom: '0.75rem'
        }}>
          <span>Patient Workspace</span>
        </div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Patient Login</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.35rem' }}>
          Access your consultations, prescriptions, and medical reports
        </p>
      </div>

      {/* Prominent Continue with Google button */}
      <Button
        type="button"
        variant="google"
        onClick={handleGoogleSignIn}
        disabled={googleLoading || loading}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.75rem',
          fontWeight: 600,
          padding: '0.75rem',
          fontSize: '0.95rem'
        }}
      >
        <svg width="20" height="20" viewBox="0 0 18 18">
          <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.616z"/>
          <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
          <path fill="#FBBC05" d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z"/>
          <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z"/>
        </svg>
        {googleLoading ? 'Connecting to Google...' : 'Continue with Google'}
      </Button>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        margin: '1.25rem 0',
        color: 'var(--text-muted)',
        fontSize: '0.8rem',
        textTransform: 'uppercase'
      }}>
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
        <span style={{ padding: '0 0.75rem', fontWeight: 600 }}>Or with Patient Email</span>
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
      </div>

      {/* Error message banner */}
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

      {/* OAuth Configuration guidance notice */}
      {oauthNotice && (
        <div className="alert alert-info" role="status" style={{ marginBottom: '1rem' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <div>{oauthNotice}</div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="patient-login-email">Registered Email Address</label>
          <input
            id="patient-login-email"
            type="email"
            className="form-input"
            placeholder="patient@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label" htmlFor="patient-login-password">Password</label>
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              style={{ fontSize: '0.8rem', color: 'var(--primary-600)', fontWeight: 600 }}
            >
              Forgot Password?
            </Link>
          </div>
          <PasswordInput
            id="patient-login-password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            autoComplete="current-password"
            disabled={loading}
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={loading}
          style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem' }}
        >
          {loading ? (
            <>
              <span className="btn-spinner" />
              <span>Verifying credentials...</span>
            </>
          ) : (
            'Sign In to Patient Portal'
          )}
        </Button>
      </form>

      <DemoCredentialsBox
        roles={['PATIENT']}
        onFill={(demoEmail, demoPassword) => {
          setEmail(demoEmail);
          setPassword(demoPassword);
        }}
      />

      <div style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
        Do not have an account?{' '}
        <Link to={ROUTES.REGISTER} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
          Register as Patient
        </Link>
      </div>

      {/* Workspace Switchers */}
      <div style={{
        marginTop: '1.5rem',
        paddingTop: '1rem',
        borderTop: '1px solid var(--border-color)',
        fontSize: '0.825rem',
        textAlign: 'center'
      }}>
        <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
          Hospital Staff & Specialist Access:
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to={ROUTES.DOCTOR_LOGIN} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
            Doctor Login
          </Link>
          <span style={{ color: 'var(--border-color)' }}>•</span>
          <Link to={ROUTES.RECEPTIONIST_LOGIN} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
            Receptionist Login
          </Link>
          <span style={{ color: 'var(--border-color)' }}>•</span>
          <Link to={ROUTES.LAB_LOGIN} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
            Laboratory Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PatientLoginPage;
