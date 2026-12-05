/**
 * Backend API Configuration & Endpoints
 */

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' ? `${window.location.origin}/api` : 'http://localhost:8080/api');

export const ENDPOINTS = {
  // Auth & Profile
  AUTH_ME: `${API_BASE_URL}/auth/me`,
  SYNC_PROFILE: `${API_BASE_URL}/auth/sync-profile`,
  RESOLVE_STAFF_IDENTITY: `${API_BASE_URL}/public/auth/resolve-staff-identity`,
  
  // Role-specific domains
  RECEPTIONIST: {
    DASHBOARD: `${API_BASE_URL}/receptionist/dashboard`,
  },
  ADMIN: {
    DASHBOARD: `${API_BASE_URL}/admin/dashboard`,
    STAFF: `${API_BASE_URL}/admin/staff`,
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
    PROFILE: `${API_BASE_URL}/patient/profile`,
    COMPLETE_PROFILE: `${API_BASE_URL}/patient/complete-profile`,
    LINK_WALKIN: `${API_BASE_URL}/patient/link-walkin`,
    DOCTORS: `${API_BASE_URL}/patient/doctors`,
    DOCTOR_DETAILS: (doctorId) => `${API_BASE_URL}/patient/doctors/${doctorId}`,
    DOCTOR_SLOTS: (doctorId) => `${API_BASE_URL}/patient/doctors/${doctorId}/slots`,
    BOOK_APPOINTMENT: `${API_BASE_URL}/patient/appointments/book`,
    APPOINTMENTS: `${API_BASE_URL}/patient/appointments`,
    APPOINTMENT_DETAILS: (appointmentId) => `${API_BASE_URL}/patient/appointments/${appointmentId}`,
    RESCHEDULE_APPOINTMENT: (appointmentId) => `${API_BASE_URL}/patient/appointments/${appointmentId}/reschedule`,
    CANCEL_APPOINTMENT: (appointmentId) => `${API_BASE_URL}/patient/appointments/${appointmentId}/cancel`,
    MY_APPOINTMENTS: `${API_BASE_URL}/patient/appointments`,
    MY_PRESCRIPTIONS: `${API_BASE_URL}/patient/prescriptions`,
    PRESCRIPTION_DETAILS: (prescriptionId) => `${API_BASE_URL}/patient/prescriptions/${prescriptionId}`,
    MY_RECORDS: `${API_BASE_URL}/patient/records`,
    RECORD_DETAILS: (recordId) => `${API_BASE_URL}/patient/records/${recordId}`,
  },
  LABORATORY: {
    DASHBOARD: `${API_BASE_URL}/laboratory/dashboard`,
    TESTS: `${API_BASE_URL}/laboratory/tests`,
    RESULTS: `${API_BASE_URL}/laboratory/results`,
  },
};
