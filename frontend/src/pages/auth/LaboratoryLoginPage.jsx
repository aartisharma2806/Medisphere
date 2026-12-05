import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES, USER_ROLES } from '../../utils/constants';
import Button from '../../components/common/Button';
import PasswordInput from '../../components/common/PasswordInput';
import { authService } from '../../services/authService';
import DemoCredentialsBox from '../../components/forms/DemoCredentialsBox';

export const LaboratoryLoginPage = () => {
  const { login, logout, applyAuthenticatedSession } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [resolvedNotice, setResolvedNotice] = useState('');
  const [showActivationHelp, setShowActivationHelp] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setResolvedNotice('');
    setLoading(true);

    try {
      let emailToAuthenticate = identifier.trim();

      // If not already an official @medisphere.com email, attempt resolving via backend (supports Staff ID like LAB-1001 or personal email)
      if (!emailToAuthenticate.toLowerCase().endsWith('@medisphere.com')) {
        setResolvedNotice('Resolving laboratory staff identifier...');
      }
      const { email: resolvedEmail, identity } = await authService.resolveStaffEmailOrPassThrough(
        emailToAuthenticate,
        'Your laboratory account has been deactivated. Please contact administration.'
      );
      emailToAuthenticate = resolvedEmail;
      if (identity) {
        setResolvedNotice(`Authenticating as ${identity.fullName || identity.staffId}...`);
      }

      // Authenticate with Supabase
      const authData = await login(emailToAuthenticate, password);
      const token = authData?.session?.access_token;

      // Verify trusted profile strictly from Spring Boot PostgreSQL
      const profile = await authService.fetchCurrentUserProfile(token);
      if (!profile || !profile.role) {
        await logout();
        throw new Error('Unable to verify laboratory staff profile from server. Access denied.');
      }

      if (profile.isActive === false) {
        await logout();
        throw new Error('Your laboratory account has been deactivated. Please contact hospital administration.');
      }

      const assignedRole = profile.role;

      // Strict role check: must be LABORATORY_STAFF or LAB_STAFF (or ADMIN)
      const isLab = assignedRole === USER_ROLES.LABORATORY || 
                    assignedRole === USER_ROLES.LABORATORY_STAFF || 
                    assignedRole === 'LAB_STAFF' || 
                    assignedRole === 'LABORATORY_STAFF' || 
                    assignedRole === USER_ROLES.ADMIN;

      if (!isLab) {
        await logout();
        throw new Error('Access denied. This workspace is reserved exclusively for Diagnostic Laboratory Staff. Please use your designated workspace.');
      }

      // Commit verified profile and role before navigating
      applyAuthenticatedSession(profile, authData?.session);

      // Navigate to Diagnostic Laboratory Workspace
      navigate(ROUTES.LAB_DASHBOARD, { replace: true });
    } catch (err) {
      console.error('[MediSphere] Laboratory login error:', err);
      const msg = err.response?.data?.message || err.message || '';
      if (msg.toLowerCase().includes('invalid api key')) {
        setErrorMessage('Invalid Supabase API Key: The VITE_SUPABASE_ANON_KEY in frontend/.env is invalid. Please copy your project\'s "anon public" key (starts with eyJ...) from Supabase Dashboard → Settings → API.');
      } else if (msg.toLowerCase().includes('invalid login credentials')) {
        setErrorMessage('Invalid laboratory credentials or password.');
      } else {
        setErrorMessage(msg || 'Laboratory authentication failed. Please verify credentials.');
      }
    } finally {
      setLoading(false);
      setResolvedNotice('');
    }
  };

  return (
    <div className="card" style={{ maxWidth: '440px', margin: '0 auto', border: '1px solid var(--border-color)' }}>
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.25rem 0.75rem',
          borderRadius: '9999px',
          backgroundColor: '#fef3c7',
          color: '#92400e',
          border: '1px solid #fde68a',
          fontSize: '0.8rem',
          fontWeight: 700,
          marginBottom: '0.75rem'
        }}>
          <span>Laboratory Workspace</span>
        </div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Laboratory Staff Login</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.35rem' }}>
          Diagnostic Testing, Specimen Intake & Pathology Services
        </p>
      </div>

      {/* Account Activation guidance for newly onboarded lab personnel */}
      {showActivationHelp && (
        <div className="alert alert-info" style={{ marginBottom: '1.25rem', fontSize: '0.825rem', lineHeight: 1.5 }}>
          <div>
            <strong>Newly Onboarded Laboratory Technician?</strong>
            <p style={{ margin: '0.35rem 0 0' }}>
              Laboratory accounts are created by Hospital Administration. Please check your personal email for the single-use
              activation link to set your password before signing in.
            </p>
          </div>
          <button
            onClick={() => setShowActivationHelp(false)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Error message banner */}
      {errorMessage && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
          </svg>
          <div>{errorMessage}</div>
        </div>
      )}

      {/* Resolution progress notice */}
      {resolvedNotice && (
        <div className="alert alert-info" role="status" style={{ marginBottom: '1rem' }}>
          <span className="btn-spinner" style={{ borderColor: 'var(--info) transparent var(--info) transparent' }} />
          <div>{resolvedNotice}</div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="lab-identifier">Official Login ID or Staff ID</label>
          <input
            id="lab-identifier"
            type="text"
            className="form-input"
            placeholder="e.g. firstname.lastname.lab@medisphere.com or LAB-1001"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoComplete="username"
            disabled={loading}
          />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
            Use your official MediSphere login ID (<code>firstname.lastname.lab@medisphere.com</code>) or Staff ID (<code>LAB-1001</code>).
          </span>
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label" htmlFor="lab-password">Password</label>
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              style={{ fontSize: '0.8rem', color: 'var(--primary-600)', fontWeight: 600 }}
            >
              Forgot Password?
            </Link>
          </div>
          <PasswordInput
            id="lab-password"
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
              <span>Verifying Lab Credentials...</span>
            </>
          ) : (
            'Sign In to Diagnostic Workspace'
          )}
        </Button>
      </form>

      <DemoCredentialsBox
        roles={['LABORATORY_STAFF']}
        onFill={(demoId, demoPassword) => {
          setIdentifier(demoId);
          setPassword(demoPassword);
        }}
      />

      {/* Activate Account Link */}
      <div style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.85rem' }}>
        <button
          type="button"
          onClick={() => setShowActivationHelp(!showActivationHelp)}
          style={{ background: 'none', border: 'none', color: 'var(--primary-600)', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
        >
          New Lab Staff? Activate Account from Email
        </button>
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
          Switch Workspace:
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to={ROUTES.PATIENT_LOGIN} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
            Patient Login
          </Link>
          <span style={{ color: 'var(--border-color)' }}>•</span>
          <Link to={ROUTES.DOCTOR_LOGIN} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
            Doctor Login
          </Link>
          <span style={{ color: 'var(--border-color)' }}>•</span>
          <Link to={ROUTES.RECEPTIONIST_LOGIN} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
            Receptionist Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LaboratoryLoginPage;
