import api from './api';
import { ENDPOINTS } from '../config/apiConfig';

/**
 * Service managing staff provisioning and administration via Spring Boot backend API.
 */
export const staffService = {
  /**
   * Fetch list of staff with optional filtering parameters
   * @param {Object} [params] - { search, role, isActive, status }
   */
  async getStaffList(params = {}) {
    const response = await api.get(ENDPOINTS.ADMIN.STAFF, { params });
    return response.data;
  },

  /**
   * Fetch specific staff details by ID
   * @param {string} id - Staff UUID
   */
  async getStaffById(id) {
    const response = await api.get(`${ENDPOINTS.ADMIN.STAFF}/${id}`);
    return response.data;
  },

  /**
   * Provision a new hospital staff member
   * @param {Object} staffData - { fullName, email, phoneNumber, staffId, department, role, notes }
   */
  async provisionStaff(staffData) {
    const response = await api.post(ENDPOINTS.ADMIN.STAFF, staffData);
    return response.data;
  },

  /**
   * Resend onboarding invitation email
   * @param {string} id - Staff UUID
   */
  async resendInvitation(id) {
    const response = await api.post(`${ENDPOINTS.ADMIN.STAFF}/${id}/resend-invitation`);
    return response.data;
  },

  /**
   * Activate or deactivate a staff member's account
   * @param {string} id - Staff UUID
   * @param {boolean} isActive - New status flag
   */
  async updateStaffStatus(id, isActive) {
    const response = await api.patch(`${ENDPOINTS.ADMIN.STAFF}/${id}/status`, { isActive });
    return response.data;
  },

  /**
   * Update details of an existing staff member
   * @param {string} id - Staff UUID
   * @param {Object} staffData - { fullName, phoneNumber, department, role, notes }
   */
  async updateStaff(id, staffData) {
    const response = await api.put(`${ENDPOINTS.ADMIN.STAFF}/${id}`, staffData);
    return response.data;
  },

  /**
   * Fetch pending or invited staff accounts
   */
  async getStaffInvitations() {
    const response = await api.get(`${ENDPOINTS.ADMIN.STAFF}/invitations`);
    return response.data;
  },

  /**
   * Fetch aggregated admin dashboard statistics directly from the database
   */
  async getDashboardStatistics() {
    const response = await api.get(ENDPOINTS.ADMIN.DASHBOARD);
    return response.data;
  },
};

export default staffService;
