import api from './api';

/**
 * Service coordinating Doctor clinical REST API calls.
 */
export const doctorService = {
  /**
   * Retrieves aggregated KPI metrics and clinical feeds for the Doctor Dashboard.
   */
  async getDashboardOverview() {
    const res = await api.get('/doctor/dashboard');
    return res.data?.data || res.data;
  },

  /**
   * Retrieves doctor appointments with search and status filters.
   */
  async getAppointments({ search = '', status = '', date = '' } = {}) {
    const params = {};
    if (search) params.search = search;
    if (status && status !== 'ALL') params.status = status;
    if (date) params.date = date;

    const res = await api.get('/doctor/appointments', { params });
    return res.data?.data || res.data || [];
  },

  /**
   * Retrieves single appointment details.
   */
  async getAppointmentById(id) {
    const res = await api.get(`/doctor/appointments/${id}`);
    return res.data?.data || res.data;
  },

  /**
   * Updates an appointment's status (e.g. IN_PROGRESS, COMPLETED, CANCELLED).
   */
  async updateAppointmentStatus(id, status) {
    const res = await api.patch(`/doctor/appointments/${id}/status`, { status });
    return res.data?.data || res.data;
  },

  /**
   * Retrieves assigned patients directory.
   */
  async getAssignedPatients(search = '') {
    const params = {};
    if (search) params.search = search;

    const res = await api.get('/doctor/patients', { params });
    return res.data?.data || res.data || [];
  },

  /**
   * Retrieves comprehensive clinical medical record for a patient.
   */
  async getPatientDetails(id) {
    const res = await api.get(`/doctor/patients/${id}`);
    return res.data?.data || res.data;
  },

  /**
   * Saves or updates a clinical consultation record.
   */
  async saveConsultation(consultationData) {
    const res = await api.post('/doctor/consultations', consultationData);
    return res.data?.data || res.data;
  },

  /**
   * Retrieves consultation history.
   */
  async getConsultations({ patientId, search = '' } = {}) {
    const params = {};
    if (patientId) params.patientId = patientId;
    if (search) params.search = search;

    const res = await api.get('/doctor/consultations', { params });
    return res.data?.data || res.data || [];
  },

  /**
   * Issues a digital medication prescription.
   */
  async createPrescription(prescriptionData) {
    const res = await api.post('/doctor/prescriptions', prescriptionData);
    return res.data?.data || res.data;
  },

  /**
   * Retrieves digital prescription history.
   */
  async getPrescriptions({ patientId, search = '' } = {}) {
    const params = {};
    if (patientId) params.patientId = patientId;
    if (search) params.search = search;

    const res = await api.get('/doctor/prescriptions', { params });
    return res.data?.data || res.data || [];
  },

  /**
   * Retrieves diagnostic laboratory reports (read-only for doctors).
   */
  async getLabReports({ patientId, status = '', search = '' } = {}) {
    const params = {};
    if (patientId) params.patientId = patientId;
    if (status && status !== 'ALL') params.status = status;
    if (search) params.search = search;

    const res = await api.get('/doctor/lab-reports', { params });
    return res.data?.data || res.data || [];
  },

  /**
   * Retrieves doctor daily consultation schedule and slot availability.
   */
  async getSchedule(date = '') {
    const params = {};
    if (date) params.date = date;

    const res = await api.get('/doctor/schedule', { params });
    return res.data?.data || res.data;
  },

  /**
   * Retrieves doctor clinical notifications.
   */
  async getNotifications() {
    const res = await api.get('/doctor/notifications');
    return res.data?.data || res.data || [];
  },

  /**
   * Retrieves doctor credentials and profile.
   */
  async getProfile() {
    const res = await api.get('/doctor/profile');
    return res.data?.data || res.data;
  },

  /**
   * Updates doctor credentials, fee, biography, or availability.
   */
  async updateProfile(profileData) {
    const res = await api.put('/doctor/profile', profileData);
    return res.data?.data || res.data;
  },
};

export default doctorService;

