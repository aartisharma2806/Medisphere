import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES, USER_ROLES } from '../../utils/constants';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';
import { authService } from '../../services/authService';
import { patientService } from '../../services/patientService';
import { supabase } from '../../config/supabaseClient';

export const OAuthCallbackPage = () => {
  const { applyAuthenticatedSession, setOauthError } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('Verifying Google credentials...');
  const [errorMessage, setErrorMessage] = useState('');
  const processedRef = useRef(false);

  useEffect(() => {
    // Avoid double-execution in React 18 Strict Mode
    if (processedRef.current) return;
    processedRef.current = true;

    // Safety timeout: abort infinite spinner after 15 seconds
    const timeoutTimer = setTimeout(() => {
      setLoading(false);
      setErrorMessage(
        'Authentication verification timed out. Please verify your internet connection and try signing in again.'
      );
    }, 15000);

    const processOAuthCallback = async () => {
      try {
        const search = window.location.search || '';
        const hash = window.location.hash || '';

        const searchParams = new URLSearchParams(search);
        const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.substring(1) : hash);

        // 1. Check for OAuth error returned from Google or Supabase
        const error = searchParams.get('error') || hashParams.get('error');
        const errorDescription = searchParams.get('error_description') || hashParams.get('error_description');

        if (error) {
          const cleanDesc = errorDescription
            ? decodeURIComponent(errorDescription.replace(/\+/g, ' '))
            : error === 'access_denied'
            ? 'Sign in was cancelled in Google. Please select an account to continue.'
            : 'Google authentication was not completed.';
          throw new Error(cleanDesc);
        }

        // 2. PKCE code exchange or session extraction
        const code = searchParams.get('code');
        let currentSession = null;

        if (code) {
          setStatusMessage('Exchanging authorization code for secure session...');
          try {
            const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
            if (exchangeError) {
              console.warn('[MediSphere] exchangeCodeForSession notice:', exchangeError.message);
              // If already exchanged by detectSessionInUrl, retrieve current session
              const { data: sessionData } = await supabase.auth.getSession();
              if (sessionData?.session) {
                currentSession = sessionData.session;
              } else {
                throw exchangeError;
              }
            } else {
              currentSession = data.session;
            }
          } catch (exchangeErr) {
            console.warn('[MediSphere] Code exchange fallback:', exchangeErr.message);
            const { data: fallbackData } = await supabase.auth.getSession();
            if (fallbackData?.session) {
              currentSession = fallbackData.session;
            } else {
              throw new Error(
                exchangeErr.message ||
                'Unable to exchange authorization code. The authentication request may have expired.'
              );
            }
          }
        } else {
          // Implicit flow or pre-existing session
          setStatusMessage('Retrieving active authentication session...');
          const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
          if (sessionErr) throw sessionErr;
          currentSession = sessionData?.session;
        }

        // If session not immediately available, retry briefly (up to 3 seconds)
        if (!currentSession) {
          for (let attempt = 1; attempt <= 6; attempt++) {
            await new Promise((resolve) => setTimeout(resolve, 500));
            const { data: retryData } = await supabase.auth.getSession();
            if (retryData?.session) {
              currentSession = retryData.session;
              break;
            }
          }
        }

        if (!currentSession) {
          throw new Error(
            'Authentication session could not be established. Please try signing in again.'
          );
        }

        const accessToken = currentSession.access_token;

        // 3. Extract user metadata from authenticated Google session
        const authUser = currentSession.user;
        const userMeta = authUser?.user_metadata || {};
        const firstName =
          userMeta.given_name ||
          userMeta.first_name ||
          (userMeta.name ? userMeta.name.split(' ')[0] : 'Patient');
        const lastName =
          userMeta.family_name ||
          userMeta.last_name ||
          (userMeta.name ? userMeta.name.split(' ').slice(1).join(' ') : '');

        // 4. Synchronize and verify Patient profile in PostgreSQL via Spring Boot
        setStatusMessage('Verifying patient clearance with database...');

        let profile = null;
        try {
          profile = await authService.syncUserProfile({
            firstName,
            lastName,
            role: 'PATIENT',
          }, accessToken);
        } catch (syncErr) {
          console.warn('[MediSphere] syncUserProfile fallback, trying fetchCurrentUserProfile:', syncErr.message);
          try {
            profile = await authService.fetchCurrentUserProfile(accessToken);
          } catch (profileErr) {
            console.error('[MediSphere] Could not verify profile in database:', profileErr.message);
            throw new Error(
              'Unable to verify patient database profile. Please contact IT support if the issue persists.'
            );
          }
        }

        if (!profile) {
          throw new Error('Unable to establish verified patient profile. Access denied.');
        }

        // 5. Verify account is not deactivated
        if (profile.isActive === false) {
          await authService.logout();
          throw new Error(
            'Your account has been deactivated. Please contact hospital administration.'
          );
        }

        // 6. Verify role: Google Sign-In is strictly for Patients
        if (profile.role !== USER_ROLES.PATIENT && profile.role !== USER_ROLES.ADMIN) {
          await authService.logout();
          throw new Error(
            `Access denied. Your account is registered as '${profile.role}'. Hospital staff must sign in via their designated workspace.`
          );
        }

        // 7. Verify Patient clinical record & completeness in PostgreSQL
        let patientRecord = null;
        try {
          patientRecord = await patientService.getProfile(accessToken);
        } catch (patErr) {
          console.warn('[MediSphere] Notice querying patient portal profile:', patErr.message);
        }

        // 8. Update Auth Context state
        if (applyAuthenticatedSession) {
          applyAuthenticatedSession(profile, currentSession);
        }

        clearTimeout(timeoutTimer);

        // 9. Route: if required demographic fields are missing, prompt profile completion
        if (patientRecord && patientRecord.isProfileComplete === false) {
          navigate(ROUTES.PATIENT_COMPLETE_PROFILE, {
            replace: true,
            state: { patient: patientRecord, user: authUser }
          });
        } else {
          navigate(ROUTES.PATIENT_DASHBOARD, { replace: true });
        }
      } catch (err) {
        clearTimeout(timeoutTimer);
        console.error('[MediSphere] OAuth callback error:', err);
        setLoading(false);
        setErrorMessage(
          err.response?.data?.message ||
          err.message ||
          'Google authentication could not be completed.'
        );
      }
    };

    processOAuthCallback();

    return () => {
      clearTimeout(timeoutTimer);
    };
  }, [navigate, applyAuthenticatedSession, setOauthError]);

  if (loading) {
    return <LoadingSpinner message={statusMessage} />;
  }

  return (
    <div className="card" style={{ maxWidth: '480px', margin: '2rem auto', textAlign: 'center', padding: '2rem' }}>
      <div style={{
        width: '52px',
        height: '52px',
        borderRadius: '50%',
        backgroundColor: '#fee2e2',
        color: '#dc2626',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto 1.25rem',
      }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>

      <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 0.5rem 0', color: 'var(--text-main)' }}>
        Google Sign-In Incomplete
      </h2>

      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5, marginBottom: '1.5rem' }}>
        {errorMessage}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <Button
          type="button"
          variant="primary"
          onClick={() => navigate(ROUTES.PATIENT_LOGIN, { replace: true })}
          style={{ width: '100%', padding: '0.75rem' }}
        >
          Return to Patient Login
        </Button>

        <Link
          to={ROUTES.HOME}
          style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600, marginTop: '0.5rem' }}
        >
          ← Back to MediSphere Home
        </Link>
      </div>
    </div>
  );
};

export default OAuthCallbackPage;
