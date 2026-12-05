import axios from 'axios';
import { API_BASE_URL } from '../config/apiConfig';
import { supabase } from '../config/supabaseClient';

/**
 * Pre-configured Axios client for communicating with Spring Boot REST endpoints.
 * Automatically injects the Supabase JWT Bearer token into the Authorization header.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor: attach Supabase JWT token and normalize relative URLs
api.interceptors.request.use(
  async (config) => {
    // Prevent double /api prefixing when baseURL already ends with /api
    if (config.url && config.url.startsWith('/api/')) {
      config.url = config.url.substring(4);
    }

    try {
      if (!config.headers.Authorization) {
        const { data } = await supabase.auth.getSession();
        const token = data?.session?.access_token;
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch (err) {
      console.warn('Could not retrieve Supabase session for API request:', err);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 Unauthorized globally and redirect gracefully
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('[MediSphere API] 401 Unauthorized: Session is missing, expired, or invalid.');
      
      // Prevent redirect loop if the user is already on an authentication route
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth/')) {
        try {
          await supabase.auth.signOut();
        } catch (_) {
          // Ignore signout cleanup errors
        }
        const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.href = `/auth/login?sessionExpired=true&returnUrl=${returnUrl}`;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
