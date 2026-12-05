import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_DEFAULT_REDIRECTS, ROUTES, USER_ROLES } from '../../utils/constants';
import Button from '../../components/common/Button';
import PasswordInput from '../../components/common/PasswordInput';
import { authService } from '../../services/authService';
import DemoCredentialsBox from '../../components/forms/DemoCredentialsBox';

export const StaffLoginPage = () => {
  const { login, logout, applyAuthenticatedSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [resolvedNotice, setResolvedNotice] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setResolvedNotice('');
    setLoading(true);

    try {
      let emailToAuthenticate = identifier.trim();

      // If not already an official @medisphere.com email, attempt resolving via backend
      if (!emailToAuthenticate.toLowerCase().endsWith('@medisphere.com')) {
        setResolvedNotice('Resolving staff identity...');
      }
      const { email: resolvedEmail, identity } = await authService.resolveStaffEmailOrPassThrough(
        emailToAuthenticate,
        'This staff account has been deactivated. Please contact the hospital administrator.'
      );
      emailToAuthenticate = resolvedEmail;
      if (identity) {
        setResolvedNotice(`Authenticating as ${identity.fullName || identity.staffLoginId}...`);
      }

      // Authenticate with Supabase using registered email and password
      const authData = await login(emailToAuthenticate, password);
      const token = authData?.session?.access_token;

      // Verify trusted profile and role strictly from Spring Boot PostgreSQL
      const profile = await authService.fetchCurrentUserProfile(token);
      if (!profile || !profile.role) {
        await logout();
        throw new Error('Unable to verify staff account profile from server. Access denied.');
      }

      if (profile.isActive === false) {
        await logout();
        throw new Error('This staff account has been deactivated. Please contact hospital administration.');
      }

      const assignedRole = profile.role;

      // Reject non-staff users (e.g. Patients attempting to use the staff portal)
      if (assignedRole === USER_ROLES.PATIENT) {
        await logout();
        throw new Error('Access denied. This portal is strictly for hospital staff. Please use the Patient Portal.');
      }

      // Commit verified profile and role before navigating
      applyAuthenticatedSession(profile, authData?.session);

      // Redirect staff to their authorized workspace
      const redirectPath = ROLE_DEFAULT_REDIRECTS[assignedRole] || ROUTES.RECEPTIONIST_DASHBOARD;
      navigate(redirectPath, { replace: true });
    } catch (err) {
      console.error('[MediSphere] Staff login failed:', err);
      const msg = err.response?.data?.message || err.message || '';
      if (msg.toLowerCase().includes('invalid login credentials')) {
        setErrorMessage('Invalid credentials. Please verify your Staff Login ID and password.');
      } else if (msg.toLowerCase().includes('deactivated')) {
        setErrorMessage('This staff account has been deactivated. Please contact hospital administration.');
      } else {
        setErrorMessage(msg || 'Authentication failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
      setResolvedNotice('');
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
          backgroundColor: '#e0f2fe',
          color: '#0369a1',
          border: '1px solid #bae6fd',
          fontSize: '0.8rem',
          fontWeight: 700,
          marginBottom: '0.75rem'
        }}>
          <span>Authorized Personnel Only</span>
        </div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Hospital Staff Portal</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.35rem' }}>
          Clinical, reception, and diagnostic laboratory workspaces
        </p>
      </div>

      {/* Staff onboarding notice */}
      <div style={{
        padding: '0.75rem 1rem',
        borderRadius: '8px',
        backgroundColor: 'var(--bg-app)',
        border: '1px solid var(--border-color)',
        fontSize: '0.825rem',
        color: 'var(--text-secondary)',
        lineHeight: 1.5,
        marginBottom: '1.25rem'
      }}>
        <strong style={{ color: 'var(--text-main)' }}>Staff Onboarding:</strong> Staff accounts are provisioned exclusively by Hospital Administration. New staff should use the activation link sent to their personal email.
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

      {/* Identity resolution in progress notice */}
      {resolvedNotice && (
        <div className="alert alert-info" role="status" style={{ marginBottom: '1rem' }}>
          <span className="btn-spinner" style={{ borderColor: 'var(--info) transparent var(--info) transparent' }} />
          <div>{resolvedNotice}</div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="staff-identifier">Official Login ID or Staff ID</label>
          <input
            id="staff-identifier"
            type="text"
            className="form-input"
            placeholder="e.g. firstname.lastname.role@medisphere.com or Staff ID"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoComplete="username"
            disabled={loading}
          />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
            Enter your official MediSphere login ID (<code>firstname.lastname.role@medisphere.com</code>) or Staff ID
          </span>
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label" htmlFor="staff-password">Password</label>
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              style={{ fontSize: '0.8rem', color: 'var(--primary-600)', fontWeight: 600 }}
            >
              Forgot Password?
            </Link>
          </div>
          <PasswordInput
            id="staff-password"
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
              <span>Verifying Staff Credentials...</span>
            </>
          ) : (
            'Sign In to Staff Workspace'
          )}
        </Button>
      </form>

      <DemoCredentialsBox
        roles={['DOCTOR', 'RECEPTIONIST', 'LABORATORY_STAFF']}
        title="Explore Staff Portals with Demo Credentials"
        onFill={(demoId, demoPassword) => {
          setIdentifier(demoId);
          setPassword(demoPassword);
        }}
      />

      {/* Links to Patient & Admin Portals */}
      <div style={{
        marginTop: '1.5rem',
        paddingTop: '1rem',
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        fontSize: '0.825rem',
        textAlign: 'center'
      }}>
        <div>
          Are you a patient?{' '}
          <Link to={ROUTES.PATIENT_LOGIN} style={{ fontWeight: 700, color: 'var(--primary-600)' }}>
            Patient Portal →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default StaffLoginPage;
