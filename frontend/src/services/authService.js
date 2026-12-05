
import { supabase } from '../config/supabaseClient';
import api from './api';
import { ENDPOINTS } from '../config/apiConfig';

/**
 * Authentication service wrapping Supabase Auth operations.
 */
export const authService = {

  /**
   * Sign in with Email and Password
   */
  async loginWithEmail(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  },

  /**
   * Register with Email and Password.
   * Public registration always assigns PATIENT role.
   */
  async registerWithEmail(email, password, { firstName, lastName } = {}) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName || 'User',
          last_name: lastName || '',
          role: 'PATIENT',
        },
      },
    });

    if (error) throw error;
    return data;
  },

  /**
   * Resend signup confirmation email.
   */
  async resendConfirmationEmail(email) {
    const { data, error } = await supabase.auth.resend({
      type: 'signup',
      email,
    });

    if (error) throw error;
    return data;
  },

  /**
   * Initiate Google OAuth with account chooser.
   */
  async loginWithGoogle() {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: {
          prompt: 'select_account',
        },
      },
    });

    if (error) throw error;
    return data;
  },

  /**
   * Send password reset email.
   */
  async resetPasswordForEmail(email) {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });

    if (error) throw error;
    return data;
  },

  /**
   * Update authenticated user's password.
   */
  async updatePassword(newPassword) {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) throw error;
    return data;
  },

  /**
   * Sign out current user.
   */
  async logout() {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;
  },

  /**
   * Get current session.
   */
  async getSession() {
    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;
    return data.session;
  },

  /**
   * Get current authenticated user.
   */
  async getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error) throw error;
    return data.user;
  },

  /**
   * Resolve Staff Login ID, Staff ID, or Personal Email to registered email.
   */
  async resolveStaffIdentity(identifier) {
    const response = await api.post(
      ENDPOINTS.RESOLVE_STAFF_IDENTITY,
      { identifier }
    );
    if (!response?.data || typeof response.data !== 'object') {
      throw new Error('Unable to reach MediSphere backend API (/api). Ensure Spring Boot is running on port 8080 and restart Vite.');
    }

    return response.data.data;
  },

  /**
   * Resolves a staff login identifier (Staff ID or personal email) via backend,
   * while passing official @medisphere.com addresses directly to Supabase Auth.
   * Only allows direct Supabase email fallback on HTTP 404 (e.g. non-staff Admin accounts).
   */
  async resolveStaffEmailOrPassThrough(
    identifier,
    deactivatedMessage = 'This staff account has been deactivated. Please contact hospital administration.'
  ) {
    const trimmed = (identifier || '').trim();
    if (!trimmed || trimmed.toLowerCase().endsWith('@medisphere.com')) {
      return { email: trimmed, identity: null };
    }
    try {
      const identity = await this.resolveStaffIdentity(trimmed);
      if (identity && identity.email) {
        if (identity.isActive === false) {
          throw new Error(deactivatedMessage);
        }
        return { email: identity.email, identity };
      }
      return { email: trimmed, identity: null };
    } catch (resErr) {
      if (resErr?.response?.status === 404 && trimmed.includes('@')) {
        return { email: trimmed, identity: null };
      }
      throw resErr;
    }
  },

  /**
   * Fetch trusted user profile from Spring Boot.
   * Can accept an explicit access token to avoid race conditions with storage.
   */
  async fetchCurrentUserProfile(explicitToken) {
    const config = {};
    if (explicitToken) {
      config.headers = { Authorization: `Bearer ${explicitToken}` };
    }
    const response = await api.get(ENDPOINTS.AUTH_ME, config);
    if (!response?.data || typeof response.data !== 'object') {
      throw new Error('Unable to reach MediSphere backend API (/api). Ensure Spring Boot is running on port 8080 and restart Vite.');
    }

    return response.data.data;
  },

  /**
   * Synchronize profile with backend.
   * Can accept an explicit access token to avoid race conditions with storage.
   */
  async syncUserProfile(profileData = {}, explicitToken) {
    const config = {};
    if (explicitToken) {
      config.headers = { Authorization: `Bearer ${explicitToken}` };
    }
    const response = await api.post(
      ENDPOINTS.SYNC_PROFILE,
      profileData,
      config
    );
    if (!response?.data || typeof response.data !== 'object') {
      throw new Error('Unable to reach MediSphere backend API (/api). Ensure Spring Boot is running on port 8080 and restart Vite.');
    }

    return response.data.data;
  },
};
