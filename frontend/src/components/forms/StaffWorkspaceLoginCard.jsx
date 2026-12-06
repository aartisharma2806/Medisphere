import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_DEFAULT_REDIRECTS, ROUTES, USER_ROLES } from '../../utils/constants';
import Button from '../common/Button';
import PasswordInput from '../common/PasswordInput';
import DemoCredentialsBox from './DemoCredentialsBox';
import { authService } from '../../services/authService';

/**
 * Shared staff login card component used across Doctor, Receptionist, Laboratory, and General Staff login routes.
 * Strictly password + official ID/email auth (zero patient Google OAuth exposed on staff workspaces).
 */
export const StaffWorkspaceLoginCard = ({
  workspaceBadge,
  badgeClassName = 'badge-receptionist',
  title,
  subtitle,
  identifierLabel = 'Official Login ID or Staff ID',
  identifierPlaceholder = 'e.g. name.role@medisphere.com or Staff ID',
  identifierHint,
  identifierId = 'staff-identifier',
  passwordId = 'staff-password',
  submitLabel = 'Sign In',
  verifyingLabel = 'Verifying credentials...',
  deactivatedMessage = 'Your staff account has been deactivated. Please contact hospital administration.',
  missingProfileMessage = 'Unable to verify staff account profile from server. Access denied.',
  allowedRoles = [],
  rejectPatientOnly = false,
  roleDeniedMessage = 'Access denied. Please sign in through your designated workspace.',
  invalidCredentialsMessage = 'Invalid staff credentials or password. Please verify and try again.',
  defaultRedirect = ROUTES.RECEPTIONIST_DASHBOARD,
  useRoleBasedRedirect = false,
  demoRoles = [],
  demoTitle = 'Explore with Demo Credentials',
  activationToggleLabel,
  activationHelpTitle,
  activationHelpText,
  showOnboardingBanner = false,
  resolvingNoticeText = 'Resolving staff identifier...',
  formatResolvingName = (identity) => `Authenticating as ${identity.fullName || identity.staffId || identity.staffLoginId}...`,
  switcherLinks = [],
}) => {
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

      if (!emailToAuthenticate.toLowerCase().endsWith('@medisphere.com')) {
        setResolvedNotice(resolvingNoticeText);
      }

      const { email: resolvedEmail, identity } = await authService.resolveStaffEmailOrPassThrough(
        emailToAuthenticate,
        deactivatedMessage
      );
      emailToAuthenticate = resolvedEmail;

      if (identity) {
        setResolvedNotice(formatResolvingName(identity));
      }

      const authData = await login(emailToAuthenticate, password);
      const token = authData?.session?.access_token;

      const profile = await authService.fetchCurrentUserProfile(token);
      if (!profile || !profile.role) {
        await logout();
        throw new Error(missingProfileMessage);
      }

      if (profile.isActive === false) {
        await logout();
        throw new Error(deactivatedMessage);
      }

      const assignedRole = profile.role;

      if (rejectPatientOnly && assignedRole === USER_ROLES.PATIENT) {
        await logout();
        throw new Error(roleDeniedMessage);
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(assignedRole)) {
        await logout();
        const resolvedMessage =
          typeof roleDeniedMessage === 'function' ? roleDeniedMessage(assignedRole) : roleDeniedMessage;
        throw new Error(resolvedMessage);
      }

      applyAuthenticatedSession(profile, authData?.session);

      const targetPath = useRoleBasedRedirect
        ? ROLE_DEFAULT_REDIRECTS[assignedRole] || defaultRedirect
        : defaultRedirect;
      navigate(targetPath, { replace: true });
    } catch (err) {
      console.error('[MediSphere] Staff authentication failed:', err);
      const msg = err.response?.data?.message || err.message || '';
      const lower = msg.toLowerCase();
      if (lower.includes('invalid api key')) {
        setErrorMessage('Authentication service is temporarily misconfigured. Please contact hospital technical support.');
      } else if (lower.includes('invalid login credentials')) {
        setErrorMessage(invalidCredentialsMessage);
      } else if (lower.includes('email not confirmed')) {
        setErrorMessage('Email address has not been confirmed yet. Please check your inbox or contact administration.');
      } else {
        setErrorMessage(msg || 'Authentication failed. Please verify your credentials.');
      }
    } finally {
      setLoading(false);
      setResolvedNotice('');
    }
  };

  return (
    <div className="card" style={{ maxWidth: '460px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '1.35rem' }}>
        <span className={`badge ${badgeClassName}`} style={{ marginBottom: '0.7rem' }}>
          {workspaceBadge}
        </span>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>{title}</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '0.35rem' }}>
          {subtitle}
        </p>
      </div>

      {showOnboardingBanner && (
        <div className="alert alert-info" style={{ fontSize: '0.825rem' }}>
          <div className="alert-content" style={{ flexDirection: 'column', gap: '0.25rem' }}>
            <strong style={{ color: 'var(--navy-900)' }}>Staff Onboarding Notice</strong>
            <span>
              Staff accounts are provisioned by Hospital Administration. Newly invited staff should set their password via the activation email first.
            </span>
          </div>
        </div>
      )}

      {showActivationHelp && (
        <div className="alert alert-info" style={{ fontSize: '0.825rem' }}>
          <div className="alert-content" style={{ flexDirection: 'column', gap: '0.25rem' }}>
            <strong>{activationHelpTitle}</strong>
            <p style={{ margin: 0 }}>{activationHelpText}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowActivationHelp(false)}
            aria-label="Close activation guidance"
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, color: 'inherit' }}
          >
            ✕
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-error" role="alert">
          <div className="alert-content">{errorMessage}</div>
        </div>
      )}

      {resolvedNotice && (
        <div className="alert alert-info" role="status">
          <div className="alert-content" style={{ alignItems: 'center' }}>
            <span className="btn-spinner" style={{ borderColor: 'var(--info) transparent var(--info) transparent' }} />
            <span>{resolvedNotice}</span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor={identifierId}>{identifierLabel}</label>
          <input
            id={identifierId}
            type="text"
            className="form-input"
            placeholder={identifierPlaceholder}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoComplete="username"
            disabled={loading}
          />
          {identifierHint && (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              {identifierHint}
            </span>
          )}
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label" htmlFor={passwordId}>Password</label>
            <Link to={ROUTES.FORGOT_PASSWORD} style={{ fontSize: '0.8rem', fontWeight: 600 }}>
              Forgot Password?
            </Link>
          </div>
          <PasswordInput
            id={passwordId}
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
          size="lg"
          loading={loading}
          style={{ width: '100%', marginTop: '0.35rem' }}
        >
          {loading ? verifyingLabel : submitLabel}
        </Button>
      </form>

      <DemoCredentialsBox
        roles={demoRoles}
        title={demoTitle}
        onFill={(demoId, demoPassword) => {
          setIdentifier(demoId);
          setPassword(demoPassword);
        }}
      />

      {activationToggleLabel && (
        <div style={{ textAlign: 'center', marginTop: '1.1rem', fontSize: '0.84rem' }}>
          <button
            type="button"
            onClick={() => setShowActivationHelp((prev) => !prev)}
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--primary-700)', textDecoration: 'underline' }}
          >
            {activationToggleLabel}
          </button>
        </div>
      )}

      {switcherLinks.length > 0 && (
        <div
          style={{
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-color)',
            fontSize: '0.825rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>
            Switch Workspace:
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {switcherLinks.map((item, idx) => (
              <React.Fragment key={item.to}>
                {idx > 0 && <span style={{ color: 'var(--border-strong)' }} aria-hidden="true">•</span>}
                <Link to={item.to} style={{ fontWeight: 600 }}>
                  {item.label}
                </Link>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffWorkspaceLoginCard;

