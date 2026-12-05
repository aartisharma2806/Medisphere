import api from './api';

/**
 * Service coordinating Diagnostic Laboratory REST API calls.
 */
export const laboratoryService = {
  /**
   * Retrieves aggregated KPI metrics and operational feeds.
   */
  async getDashboardOverview() {
    const res = await api.get('/laboratory/dashboard');
    return res.data?.data || res.data;
  },

  /**
   * Retrieves diagnostic test requests with filtering.
   */
  async getTestRequests({ status = '', category = '', search = '' } = {}) {
    const params = {};
    if (status && status !== 'ALL') params.status = status;
    if (category && category !== 'ALL') params.category = category;
    if (search) params.search = search;

    const res = await api.get('/laboratory/requests', { params });
    return res.data?.data || res.data || [];
  },

  /**
   * Retrieves single test order details.
   */
  async getTestRequestById(id) {
    const res = await api.get(`/laboratory/requests/${id}`);
    return res.data?.data || res.data;
  },

  /**
   * Creates a new diagnostic test order.
   */
  async createTestRequest(data) {
    const res = await api.post('/laboratory/requests', data);
    return res.data?.data || res.data;
  },

  /**
   * Records specimen sample collection.
   */
  async collectSample(id, data) {
    const res = await api.post(`/laboratory/samples/${id}/collect`, data);
    return res.data?.data || res.data;
  },

  /**
   * Rejects an unsuitable specimen sample.
   */
  async rejectSample(id, data) {
    const res = await api.post(`/laboratory/samples/${id}/reject`, data);
    return res.data?.data || res.data;
  },

  /**
   * Moves a test to active analyzer bench analysis.
   */
  async startAnalysis(id) {
    const res = await api.post(`/laboratory/tests/${id}/start`);
    return res.data?.data || res.data;
  },

  /**
   * Records test results, findings, and normal intervals.
   */
  async recordTestResults(id, data) {
    const res = await api.patch(`/laboratory/tests/${id}/results`, data);
    return res.data?.data || res.data;
  },

  /**
   * Finalizes and locks a completed test report.
   */
  async finalizeReport(id, finalizedBy = '') {
    const params = finalizedBy ? { finalizedBy } : {};
    const res = await api.post(`/laboratory/reports/${id}/finalize`, null, { params });
    return res.data?.data || res.data;
  },

  /**
   * Retrieves completed and verified laboratory reports.
   */
  async getCompletedReports(search = '') {
    const params = {};
    if (search) params.search = search;

    const res = await api.get('/laboratory/reports', { params });
    return res.data?.data || res.data || [];
  },

  /**
   * Retrieves patient directory scoped strictly to lab patient histories.
   */
  async getPatients(search = '') {
    const params = {};
    if (search) params.search = search;

    const res = await api.get('/laboratory/patients', { params });
    return res.data?.data || res.data || [];
  },

  /**
   * Lists registered patients selectable when logging a new lab test order.
   */
  async getOrderablePatients(search = '') {
    const params = {};
    if (search) params.search = search;

    const res = await api.get('/laboratory/patients/lookup', { params });
    return res.data?.data || res.data || [];
  },

  /**
   * Lists registered ordering doctors selectable when logging a new lab test order.
   */
  async getOrderableDoctors() {
    const res = await api.get('/laboratory/doctors');
    return res.data?.data || res.data || [];
  },

  /**
   * Retrieves full lab diagnostic history for a specific patient.
   */
  async getPatientHistory(patientId) {
    const res = await api.get(`/laboratory/patients/${patientId}/history`);
    return res.data?.data || res.data || [];
  },

  /**
   * Retrieves laboratory operational notifications.
   */
  async getNotifications() {
    const res = await api.get('/laboratory/notifications');
    return res.data?.data || res.data || [];
  },

  /**
   * Retrieves laboratory staff profile.
   */
  async getProfile() {
    const res = await api.get('/laboratory/profile');
    return res.data?.data || res.data;
  },

  /**
   * Updates laboratory staff profile settings.
   */
  async updateProfile(data) {
    const res = await api.put('/laboratory/profile', data);
    return res.data?.data || res.data;
  },
};

export default laboratoryService;

