import React, { createContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../config/supabaseClient';
import { authService } from '../services/authService';
import { USER_ROLES } from '../utils/constants';

export const AuthContext = createContext(null);

const safeDecode = (str) => {
  if (!str) return '';
  try {
    return decodeURIComponent(str.replace(/\+/g, ' '));
  } catch (err) {
    return str;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [profile, setProfile] = useState(null);
  const [oauthError, setOauthError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for OAuth redirect error in URL hash or query parameters
    try {
      const hash = window.location.hash;
      const search = window.location.search;
      if (hash && hash.includes('error=')) {
        const params = new URLSearchParams(hash.substring(1));
        const description = params.get('error_description') || params.get('error');
        setOauthError(safeDecode(description || 'OAuth authentication failed.'));
      } else if (search && search.includes('error=')) {
        const params = new URLSearchParams(search);
        const description = params.get('error_description') || params.get('error');
        setOauthError(safeDecode(description || 'OAuth authentication failed.'));
      }
    } catch (err) {
      console.warn('[MediSphere] Error reading URL query/hash:', err);
    }

    // Load and sync trusted backend profile from Spring Boot
    const syncTrustedProfile = async (currentSession) => {
      if (!currentSession) {
        setProfile(null);
        setRole(null);
        return null;
      }
      try {
        const backendProfile = await authService.fetchCurrentUserProfile();
        if (backendProfile) {
          if (backendProfile.isActive === false) {
            console.warn('[MediSphere] User account is deactivated. Terminating session.');
            await supabase.auth.signOut();
            setSession(null);
            setUser(null);
            setProfile(null);
            setRole(null);
            setOauthError('Your account has been deactivated. Please contact hospital administration.');
            return null;
          }
          setProfile(backendProfile);
          setRole(backendProfile.role || USER_ROLES.PATIENT);
          return backendProfile;
        }
      } catch (err) {
        console.warn('[MediSphere] Could not retrieve profile from Spring Boot API:', err.message);
      }

      // Do not grant protected workspace role when backend profile verification failed
      setProfile(null);
      setRole(null);
      return null;
    };

    // Check initial active session
    const initializeAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!error && data?.session) {
          setSession(data.session);
          setUser(data.session.user);
          // Skip redundant sync if on OAuth callback page
          if (typeof window === 'undefined' || !window.location.pathname.startsWith('/auth/callback')) {
            await syncTrustedProfile(data.session);
          }
        }
      } catch (err) {
        console.warn('[MediSphere] Could not restore active session:', err.message);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // Subscribe to auth state changes (login, logout, token refresh)
    let unsubscribeFn = () => {};
    try {
      const authListener = supabase.auth.onAuthStateChange(async (event, currentSession) => {
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        if (currentSession && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
          // Defer to OAuthCallbackPage when completing OAuth redirect
          if (typeof window === 'undefined' || !window.location.pathname.startsWith('/auth/callback')) {
            await syncTrustedProfile(currentSession);
          }
        } else if (!currentSession) {
          setProfile(null);
          setRole(null);
        }
        setLoading(false);
      });

      if (authListener?.data?.subscription?.unsubscribe) {
        unsubscribeFn = () => authListener.data.subscription.unsubscribe();
      }
    } catch (err) {
      console.warn('[MediSphere] Error setting up auth state listener:', err.message);
      setLoading(false);
    }

    return () => {
      unsubscribeFn();
    };
  }, []);

  const login = (email, password) => authService.loginWithEmail(email, password);
  const register = (email, password, metadata) => authService.registerWithEmail(email, password, metadata);
  const resendConfirmationEmail = (email) => authService.resendConfirmationEmail(email);
  const loginWithGoogle = () => authService.loginWithGoogle();
  const applyAuthenticatedSession = (verifiedProfile, nextSession = null) => {
    if (nextSession) {
      setSession(nextSession);
      setUser(nextSession.user ?? null);
    }
    setProfile(verifiedProfile || null);
    setRole(verifiedProfile?.role || null);
  };
  const logout = () => {
    setProfile(null);
    setRole(null);
    setSession(null);
    setUser(null);
    return authService.logout();
  };
  const resetPassword = (email) => authService.resetPasswordForEmail(email);
  const updatePassword = (newPassword) => authService.updatePassword(newPassword);

  const value = {
    user,
    session,
    role,
    profile,
    setProfile,
    applyAuthenticatedSession,
    loading,
    oauthError,
    setOauthError,
    isAuthenticated: !!session,
    login,
    register,
    resendConfirmationEmail,
    loginWithGoogle,
    logout,
    resetPassword,
    updatePassword,
    refreshProfile: () => syncTrustedProfile(session),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
