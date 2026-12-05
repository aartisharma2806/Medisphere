import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES, USER_ROLES } from '../../utils/constants';
import Button from '../../components/common/Button';
import PasswordInput from '../../components/common/PasswordInput';
import { authService } from '../../services/authService';
import DemoCredentialsBox from '../../components/forms/DemoCredentialsBox';

export const ReceptionistLoginPage = () => {
  const { login, logout, applyAuthenticatedSession } = useAuth();
  const navigate = useNavigate();

  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [resolvedNotice, setResolvedNotice] = useState('');
  const [showActivationHelp, setShowActivationHelp] = useState(false);

  // --------------------------------------------------------------------------
  // LOGIN SUBMISSION HANDLER
  // --------------------------------------------------------------------------
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setResolvedNotice('');
    setLoading(true);

    try {
      let emailToAuthenticate = identifier.trim();

      // Resolve Staff ID or personal email to registered Supabase login email if not already @medisphere.com
      if (!emailToAuthenticate.toLowerCase().endsWith('@medisphere.com')) {
        setResolvedNotice('Resolving receptionist staff identifier...');
      }
      const { email: resolvedEmail, identity } = await authService.resolveStaffEmailOrPassThrough(
        emailToAuthenticate,
        'Your receptionist account has been deactivated. Please contact administration.'
      );
      emailToAuthenticate = resolvedEmail;
      if (identity) {
        setResolvedNotice(`Authenticating as ${identity.fullName || identity.staffId}...`);
      }

      // Authenticate with Supabase
      const authData = await login(emailToAuthenticate, password);
      const token = authData?.session?.access_token;

      // Verify trusted backend profile strictly from Spring Boot PostgreSQL
      const profile = await authService.fetchCurrentUserProfile(token);
      if (!profile || !profile.role) {
        await logout();
        throw new Error('Unable to verify receptionist account profile from server. Access denied.');
      }

      if (profile.isActive === false) {
        await logout();
        throw new Error('Your receptionist account has been deactivated. Please contact hospital administration.');
      }

      const assignedRole = profile.role;

      // Strict role check: must be RECEPTIONIST or ADMIN
      const isAllowed =
        assignedRole === USER_ROLES.RECEPTIONIST ||
        assignedRole === USER_ROLES.ADMIN ||
        assignedRole === 'RECEPTIONIST' ||
        assignedRole === 'ADMIN';

      if (!isAllowed) {
        await logout();
        throw new Error(
          'Access denied. Receptionist privileges are assigned strictly through authorized server-side staff provisioning. (Current role: ' + (assignedRole || 'PATIENT') + ')'
        );
      }

      // Commit verified profile and role before navigating so ProtectedRoute never sees a stale null role
      applyAuthenticatedSession(profile, authData?.session);

      // Navigate to Receptionist Desk
      navigate(ROUTES.RECEPTIONIST_DASHBOARD, { replace: true });
    } catch (err) {
      console.error('[MediSphere] Receptionist login error:', err);
      const msg = err.response?.data?.message || err.message || '';
      if (msg.toLowerCase().includes('invalid api key')) {
        setErrorMessage('Invalid Supabase API Key: Please verify VITE_SUPABASE_ANON_KEY in frontend/.env.');
      } else if (msg.toLowerCase().includes('invalid login credentials')) {
        setErrorMessage('Invalid receptionist credentials or password.');
      } else if (msg.toLowerCase().includes('email not confirmed')) {
        setErrorMessage('Email address has not been confirmed yet. Please check your inbox/spam or contact administration.');
      } else {
        setErrorMessage(msg || 'Receptionist authentication failed. Please verify credentials.');
      }
    } finally {
      setLoading(false);
      setResolvedNotice('');
    }
  };

  return (
    <div className="card" style={{ maxWidth: '480px', margin: '0 auto', border: '1px solid var(--border-color)', borderRadius: '12px' }}>
      {/* Workspace Header */}
      <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.25rem 0.75rem',
          borderRadius: '9999px',
          backgroundColor: '#e0f2fe',
          color: '#0369a1',
          border: '1px solid #bae6fd',
          fontSize: '0.8rem',
          fontWeight: 700,
          marginBottom: '0.65rem'
        }}>
          <span>Receptionist & Operations Workspace</span>
        </div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
          Receptionist Login
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.35rem' }}>
          Front Desk, Patient Intake & OPD Operations
        </p>
      </div>

      {/* Account Activation guidance */}
      {showActivationHelp && (
        <div className="alert alert-info" style={{ marginBottom: '1.25rem', fontSize: '0.825rem', lineHeight: 1.5 }}>
          <div>
            <strong>Newly Invited Receptionist?</strong>
            <p style={{ margin: '0.35rem 0 0' }}>
              Receptionist accounts are provisioned exclusively by Hospital Administration. Use the activation link from your invitation email to set your password before signing in.
            </p>
          </div>
          <button
            type="button"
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
            <line x1="12" y1="16" x2="12.01" y2="16" />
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

      <form onSubmit={handleLoginSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="receptionist-identifier">Official Login ID or Staff ID</label>
          <input
            id="receptionist-identifier"
            type="text"
            className="form-input"
            placeholder="firstname.lastname.receptionist@medisphere.com or REC-1001"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoComplete="username"
            disabled={loading}
          />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
            Use your provisioned staff login ID or Staff ID (e.g. <code>REC-1001</code>).
          </span>
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label" htmlFor="receptionist-password">Password</label>
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              style={{ fontSize: '0.8rem', color: 'var(--primary-600)', fontWeight: 600 }}
            >
              Forgot Password?
            </Link>
          </div>
          <PasswordInput
            id="receptionist-password"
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
              <span>Verifying Reception Credentials...</span>
            </>
          ) : (
            'Sign In to Reception Desk'
          )}
        </Button>
      </form>

      <DemoCredentialsBox
        roles={['RECEPTIONIST']}
        onFill={(demoId, demoPassword) => {
          setIdentifier(demoId);
          setPassword(demoPassword);
        }}
      />

      {/* Quick Help Link */}
      <div style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.85rem' }}>
        <button
          type="button"
          onClick={() => setShowActivationHelp(!showActivationHelp)}
          style={{ background: 'none', border: 'none', color: 'var(--primary-600)', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
        >
          New Receptionist? Need Help Activating Account?
        </button>
      </div>

      {/* Workspace Switchers Footer */}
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
          <Link to={ROUTES.LAB_LOGIN} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
            Laboratory Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ReceptionistLoginPage;
