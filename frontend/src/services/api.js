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

// Request interceptor: attach Supabase JWT token
api.interceptors.request.use(
  async (config) => {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn('Could not retrieve Supabase session for API request:', err);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 Unauthorized globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('Session expired or unauthorized request to backend API.');
    }
    return Promise.reject(error);
  }
);

export default api;
