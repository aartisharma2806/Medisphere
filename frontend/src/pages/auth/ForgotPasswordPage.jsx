import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import Button from '../../components/common/Button';

export const ForgotPasswordPage = () => {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      await resetPassword(email);
      setSuccessMessage(
        'If an account exists with this email address, a password reset link has been dispatched. Please check your inbox and spam folder.'
      );
    } catch (err) {
      setErrorMessage(err.message || 'Unable to request password reset. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: '460px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>Reset Password</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1.35rem' }}>
        Enter your registered email address to receive password recovery instructions.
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
          <label className="form-label" htmlFor="reset-email">Email Address</label>
          <input
            id="reset-email"
            type="email"
            className="form-input"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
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
          {loading ? 'Sending Reset Instructions...' : 'Send Password Reset Link'}
        </Button>
      </form>

      <div style={{ textAlign: 'center', marginTop: '1.35rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
        Remembered your password?{' '}
        <Link to={ROUTES.LOGIN} style={{ fontWeight: 600 }}>
          Back to Sign In
        </Link>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
