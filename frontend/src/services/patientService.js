import api from './api';
import { ENDPOINTS } from '../config/apiConfig';

/**
 * Service for interacting with Spring Boot Patient Portal endpoints.
 * Uses the shared Axios client with Supabase JWT Bearer injection and 401 expiry handling.
 */
export const patientService = {
  /**
   * Fetches the verified patient profile for the authenticated patient.
   */
  async getProfile(explicitToken) {
    const config = {};
    if (explicitToken) {
      config.headers = { Authorization: `Bearer ${explicitToken}` };
    }
    const response = await api.get(ENDPOINTS.PATIENT.PROFILE, config);
    return response.data?.data;
  },

  /**
   * Completes required demographic and emergency contact details for a Google-authenticated patient.
   */
  async completeProfile(profileData, explicitToken) {
    const config = {};
    if (explicitToken) {
      config.headers = { Authorization: `Bearer ${explicitToken}` };
    }
    const response = await api.post(ENDPOINTS.PATIENT.COMPLETE_PROFILE, profileData, config);
    return response.data?.data;
  },

  /**
   * Verifies identity and links an unlinked hospital walk-in patient record
   * to the currently authenticated patient account.
   */
  async linkWalkInPatient(linkData, explicitToken) {
    const config = {};
    if (explicitToken) {
      config.headers = { Authorization: `Bearer ${explicitToken}` };
    }
    const response = await api.post(ENDPOINTS.PATIENT.LINK_WALKIN, linkData, config);
    return response.data?.data;
  },

  /**
   * Fetches real database-derived dashboard statistics and activity timeline.
   */
  async getDashboard() {
    const response = await api.get(ENDPOINTS.PATIENT.DASHBOARD);
    return response.data?.data;
  },

  /**
   * Fetches hospital doctor directory filtered by specialization, search query, and/or availability.
   * Accepts either a specialization string (legacy call) or a filter object { specialization, search, available }.
   */
  async getDoctors(filters) {
    const params = {};
    if (typeof filters === 'string') {
      if (filters && filters !== 'ALL') {
        params.specialization = filters;
      }
    } else if (filters && typeof filters === 'object') {
      if (filters.specialization && filters.specialization !== 'ALL') {
        params.specialization = filters.specialization;
      }
      if (filters.search && filters.search.trim()) {
        params.search = filters.search.trim();
      }
      if (filters.available !== undefined && filters.available !== null && filters.available !== 'ALL' && filters.available !== '') {
        params.available = filters.available === true || filters.available === 'AVAILABLE' || filters.available === 'true';
      }
    }
    const response = await api.get(ENDPOINTS.PATIENT.DOCTORS, { params });
    return response.data?.data || [];
  },

  /**
   * Fetches approved public profile details and the authenticated patient's own visit history with a doctor.
   */
  async getDoctorDetails(doctorId) {
    const response = await api.get(ENDPOINTS.PATIENT.DOCTOR_DETAILS(doctorId));
    return response.data?.data;
  },

  /**
   * Fetches real-time available 30-minute consultation slots for a doctor on a specific date.
   */
  async getDoctorSlots(doctorId, date) {
    const params = {};
    if (date) {
      params.date = date;
    }
    const response = await api.get(ENDPOINTS.PATIENT.DOCTOR_SLOTS(doctorId), { params });
    return response.data?.data;
  },

  /**
   * Books a consultation appointment for the authenticated patient.
   */
  async bookAppointment(bookingData) {
    const response = await api.post(ENDPOINTS.PATIENT.BOOK_APPOINTMENT, bookingData);
    return response.data?.data;
  },

  /**
   * Retrieves all appointments belonging strictly to the authenticated patient.
   */
  async getAppointments() {
    const response = await api.get(ENDPOINTS.PATIENT.APPOINTMENTS);
    return response.data?.data || [];
  },

  /**
   * Retrieves verified details for a single appointment owned by the authenticated patient.
   */
  async getAppointmentDetails(id) {
    const response = await api.get(ENDPOINTS.PATIENT.APPOINTMENT_DETAILS(id));
    return response.data?.data;
  },

  /**
   * Reschedules an eligible appointment owned by the authenticated patient.
   */
  async rescheduleAppointment(id, data) {
    const response = await api.put(ENDPOINTS.PATIENT.RESCHEDULE_APPOINTMENT(id), data);
    return response.data?.data;
  },

  /**
   * Cancels an eligible appointment owned by the authenticated patient.
   */
  async cancelAppointment(id, data) {
    const payload = typeof data === 'string' ? { reason: data } : data || {};
    const response = await api.put(ENDPOINTS.PATIENT.CANCEL_APPOINTMENT(id), payload);
    return response.data?.data;
  },

  /**
   * Retrieves permitted consultation/medical records belonging strictly to the authenticated patient.
   */
  async getMedicalRecords(filters = {}) {
    const params = {};
    if (filters.search && filters.search.trim()) {
      params.search = filters.search.trim();
    }
    if (filters.fromDate) {
      params.fromDate = filters.fromDate;
    }
    if (filters.toDate) {
      params.toDate = filters.toDate;
    }
    const response = await api.get(ENDPOINTS.PATIENT.MY_RECORDS, { params });
    return response.data?.data || [];
  },

  /**
   * Retrieves a single medical consultation record belonging strictly to the authenticated patient.
   */
  async getMedicalRecordDetails(recordId) {
    const response = await api.get(ENDPOINTS.PATIENT.RECORD_DETAILS(recordId));
    return response.data?.data;
  },

  /**
   * Retrieves digital prescriptions belonging strictly to the authenticated patient.
   */
  async getPrescriptions(filters = {}) {
    const params = {};
    if (filters.status && filters.status !== 'ALL') {
      params.status = filters.status;
    }
    if (filters.search && filters.search.trim()) {
      params.search = filters.search.trim();
    }
    const response = await api.get(ENDPOINTS.PATIENT.MY_PRESCRIPTIONS, { params });
    return response.data?.data || [];
  },

  /**
   * Retrieves details for a single prescription belonging strictly to the authenticated patient.
   */
  async getPrescriptionDetails(prescriptionId) {
    const response = await api.get(ENDPOINTS.PATIENT.PRESCRIPTION_DETAILS(prescriptionId));
    return response.data?.data;
  },
};

export default patientService;
