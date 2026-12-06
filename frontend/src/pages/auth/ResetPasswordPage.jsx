import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import Button from '../../components/common/Button';
import PasswordInput from '../../components/common/PasswordInput';

export const ResetPasswordPage = () => {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const redirectTimerRef = useRef(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify your entries.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters in length.');
      return;
    }

    setLoading(true);

    try {
      await updatePassword(password);
      setSuccessMessage('Your password has been updated. Redirecting to sign in...');
      redirectTimerRef.current = setTimeout(() => {
        navigate(ROUTES.LOGIN);
      }, 2200);
    } catch (err) {
      setErrorMessage(err.message || 'Unable to update password. Your recovery session may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: '460px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>Create New Password</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1.35rem' }}>
        Please enter a strong new password for your MediSphere account.
      </p>

      {errorMessage && (
        <div className="alert alert-error" role="alert">
          <div className="alert-content">{errorMessage}</div>
        </div>
      )}

      {successMessage && (
        <div className="alert alert-success" role="status">
          <div className="alert-content">{successMessage}</div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="new-password">New Password</label>
          <PasswordInput
            id="new-password"
            name="newPassword"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="confirm-new-password">Confirm New Password</label>
          <PasswordInput
            id="confirm-new-password"
            name="confirmNewPassword"
            placeholder="Repeat new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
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
          {loading ? 'Saving New Password...' : 'Set New Password'}
        </Button>
      </form>

      <div style={{ textAlign: 'center', marginTop: '1.35rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
        <Link to={ROUTES.LOGIN} style={{ fontWeight: 600 }}>
          Back to Sign In
        </Link>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
