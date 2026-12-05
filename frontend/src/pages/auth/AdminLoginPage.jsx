import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES, USER_ROLES } from '../../utils/constants';
import Button from '../../components/common/Button';
import PasswordInput from '../../components/common/PasswordInput';
import { authService } from '../../services/authService';

export const AdminLoginPage = () => {
  const { login, logout, applyAuthenticatedSession } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      // Authenticate with Supabase
      const authData = await login(email.trim(), password);
      const token = authData?.session?.access_token;

      // Verify administrator role from Spring Boot PostgreSQL
      const profile = await authService.fetchCurrentUserProfile(token);

      if (!profile) {
        await logout();
        throw new Error('Unable to verify administrator profile. Access denied.');
      }

      if (profile.isActive === false) {
        await logout();
        throw new Error('This administrator account has been deactivated. Please contact IT operations.');
      }

      if (profile.role !== USER_ROLES.ADMIN) {
        await logout();
        throw new Error('Access denied. Only authorized hospital administrators can access the Admin Space.');
      }

      // Commit verified profile and role before navigating
      applyAuthenticatedSession(profile, authData?.session);

      // Successfully verified Admin role -> redirect to Admin Dashboard
      navigate(ROUTES.ADMIN_DASHBOARD, { replace: true });
    } catch (err) {
      console.error('[MediSphere] Admin login failed:', err);
      const msg = err.response?.data?.message || err.message || '';
      if (msg.toLowerCase().includes('invalid api key')) {
        setErrorMessage('Invalid Supabase API Key: The VITE_SUPABASE_ANON_KEY in frontend/.env is invalid or rejected by your Supabase project. Please copy your project\'s "anon public" key (starts with eyJ...) from Supabase Dashboard → Settings → API.');
      } else if (msg.toLowerCase().includes('database error querying schema') || msg.toLowerCase().includes('database error finding user')) {
        setErrorMessage('Supabase User Schema Error: The admin record in auth.users has missing token fields from a manual SQL insert. Run the Quick Fix SQL in Supabase SQL Editor or recreate the user via Authentication → Users → Add user → Create user.');
      } else if (msg.toLowerCase().includes('invalid login credentials')) {
        setErrorMessage('Invalid administrator email or password.');
      } else {
        setErrorMessage(msg || 'Authentication failed. Please verify credentials.');
      }
    } finally {
      setLoading(false);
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
          backgroundColor: '#fef2f2',
          color: '#b91c1c',
          border: '1px solid #fecaca',
          fontSize: '0.8rem',
          fontWeight: 700,
          marginBottom: '0.75rem'
        }}>
          <span>Restricted • Hospital Administration</span>
        </div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Admin Login</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.35rem' }}>
          Operations, staff provisioning, and hospital security controls
        </p>
      </div>

      {/* Security Notice */}
      <div style={{
        padding: '0.75rem 1rem',
        borderRadius: '8px',
        backgroundColor: '#fffbeb',
        border: '1px solid #fde68a',
        fontSize: '0.825rem',
        color: '#92400e',
        lineHeight: 1.5,
        marginBottom: '1.25rem'
      }}>
        <strong>Security Notice:</strong> All administrative access is audited and logged. Only accounts with verified <code>ADMIN</code> database clearance are permitted.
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

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="admin-email">Authorized Admin Email</label>
          <input
            id="admin-email"
            type="email"
            className="form-input"
            placeholder="admin@medisphere.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label" htmlFor="admin-password">Password</label>
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              style={{ fontSize: '0.8rem', color: 'var(--primary-600)', fontWeight: 600 }}
            >
              Forgot Password?
            </Link>
          </div>
          <PasswordInput
            id="admin-password"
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
          style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem', backgroundColor: '#0f172a' }}
        >
          {loading ? (
            <>
              <span className="btn-spinner" />
              <span>Verifying Administrative Clearance...</span>
            </>
          ) : (
            'Sign In to Admin Space'
          )}
        </Button>
      </form>

      {/* Navigation Links */}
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
          <span style={{ color: 'var(--border-color)' }}>•</span>
          <Link to={ROUTES.LAB_LOGIN} style={{ fontWeight: 600, color: 'var(--primary-600)' }}>
            Laboratory Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
