import React, { createContext, useState, useEffect } from 'react';
import { supabase } from '../config/supabaseClient';
import { authService } from '../services/authService';
import { USER_ROLES } from '../utils/constants';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check initial active session
    const initializeAuth = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session) {
          setSession(data.session);
          setUser(data.session.user);
          setRole(data.session.user?.user_metadata?.role || USER_ROLES.PATIENT);
        }
      } catch (err) {
        console.error('Error checking active session:', err);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // Subscribe to auth state changes (login, logout, token refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setRole(currentSession?.user?.user_metadata?.role || (currentSession ? USER_ROLES.PATIENT : null));
      setLoading(false);
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const login = (email, password) => authService.loginWithEmail(email, password);
  const register = (email, password, metadata) => authService.registerWithEmail(email, password, metadata);
  const loginWithGoogle = () => authService.loginWithGoogle();
  const logout = () => authService.logout();

  const value = {
    user,
    session,
    role,
    loading,
    isAuthenticated: !!session,
    login,
    register,
    loginWithGoogle,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
