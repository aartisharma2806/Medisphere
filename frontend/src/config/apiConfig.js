/**
 * Backend API Configuration & Endpoints
 */

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export const ENDPOINTS = {
  // Auth & Profile
  AUTH_ME: `${API_BASE_URL}/auth/me`,
  SYNC_PROFILE: `${API_BASE_URL}/auth/sync-profile`,
  
  // Role-specific domains
  ADMIN: {
    DASHBOARD: `${API_BASE_URL}/admin/dashboard`,
    USERS: `${API_BASE_URL}/admin/users`,
    DEPARTMENTS: `${API_BASE_URL}/admin/departments`,
  },
  DOCTOR: {
    DASHBOARD: `${API_BASE_URL}/doctor/dashboard`,
    APPOINTMENTS: `${API_BASE_URL}/doctor/appointments`,
    PATIENTS: `${API_BASE_URL}/doctor/patients`,
    PRESCRIPTIONS: `${API_BASE_URL}/doctor/prescriptions`,
  },
  PATIENT: {
    DASHBOARD: `${API_BASE_URL}/patient/dashboard`,
    MY_APPOINTMENTS: `${API_BASE_URL}/patient/appointments`,
    MY_PRESCRIPTIONS: `${API_BASE_URL}/patient/prescriptions`,
    MY_RECORDS: `${API_BASE_URL}/patient/records`,
  },
  LABORATORY: {
    DASHBOARD: `${API_BASE_URL}/laboratory/dashboard`,
    TESTS: `${API_BASE_URL}/laboratory/tests`,
    RESULTS: `${API_BASE_URL}/laboratory/results`,
  },
};
