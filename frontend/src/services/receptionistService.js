import api from './api';

/**
 * Service for interacting with Spring Boot Receptionist endpoints.
 */
export const receptionistService = {
  /**
   * Fetches the Reception Desk dashboard metrics and current queue overview.
   */
  async getDashboard() {
    const response = await api.get('/receptionist/dashboard');
    return response.data?.data;
  },

  /**
   * Searches patients by name, code, phone, or email.
   */
  async searchPatients(query = '') {
    const params = query ? { query } : {};
    const response = await api.get('/receptionist/patients', { params });
    return response.data?.data || [];
  },

  /**
   * Pre-checks for duplicate patient records by email or phone.
   */
  async checkDuplicates(email, phone) {
    const response = await api.post('/receptionist/patients/check-duplicates', { email, phone });
    return response.data?.data || [];
  },

  /**
   * Registers a new patient record at the front desk.
   */
  async registerPatient(patientData) {
    const response = await api.post('/receptionist/patients', patientData);
    return response.data?.data;
  },

  /**
   * Retrieves single patient record by UUID.
   */
  async getPatientById(id) {
    const response = await api.get(`/receptionist/patients/${id}`);
    return response.data?.data;
  },

  /**
   * Updates permitted demographic and contact details for a patient.
   */
  async updatePatientDemographics(id, updateData) {
    const response = await api.put(`/receptionist/patients/${id}`, updateData);
    return response.data?.data;
  },

  /**
   * Fetches doctor availability, workload, and open consultation slots for a given date and optional department.
   */
  async getDoctorAvailability(date = '', department = '') {
    const params = {};
    if (date) params.date = date;
    if (department && department !== 'ALL') params.department = department;
    const response = await api.get('/receptionist/doctors/availability', { params });
    return response.data?.data || [];
  },

  /**
   * Searches and filters appointments.
   */
  async getAppointments(filters = {}) {
    const params = {};
    if (filters.search) params.search = filters.search;
    if (filters.doctorId) params.doctorId = filters.doctorId;
    if (filters.status && filters.status !== 'ALL') params.status = filters.status;
    if (filters.date) params.date = filters.date;

    const response = await api.get('/receptionist/appointments', { params });
    return response.data?.data || [];
  },

  /**
   * Retrieves single appointment details.
   */
  async getAppointmentById(id) {
    const response = await api.get(`/receptionist/appointments/${id}`);
    return response.data?.data;
  },

  /**
   * Reschedules an existing appointment to a new time slot.
   */
  async rescheduleAppointment(id, { newStartTime, newEndTime, reason }) {
    const response = await api.put(`/receptionist/appointments/${id}/reschedule`, {
      newStartTime,
      newEndTime,
      reason,
    });
    return response.data?.data;
  },

  /**
   * Updates appointment status (e.g. CHECKED_IN, WAITING, IN_PROGRESS, COMPLETED, CANCELLED).
   */
  async updateAppointmentStatus(id, status) {
    const response = await api.put(`/receptionist/appointments/${id}/status`, { status });
    return response.data?.data;
  },

  /**
   * Cancels an appointment.
   */
  async cancelAppointment(id, reason = '') {
    const response = await api.put(`/receptionist/appointments/${id}/cancel`, { reason });
    return response.data?.data;
  },

  /**
   * Allocates a patient to a doctor, books the appointment slot, and validates double booking on backend.
   */
  async allocatePatient(allocationData) {
    const response = await api.post('/receptionist/appointments/allocate', allocationData);
    return response.data?.data;
  },

  /**
   * Fetches real-time patient queue for OPD with queue tokens and waiting duration.
   */
  async getPatientQueue(filter = 'ACTIVE') {
    const response = await api.get('/receptionist/queue', { params: { filter } });
    return response.data?.data || [];
  },

  /**
   * Fetches consultation bills and payment statuses.
   */
  async getBills(filters = {}) {
    const params = {};
    if (filters.search) params.search = filters.search;
    if (filters.status && filters.status !== 'ALL') params.status = filters.status;
    const response = await api.get('/receptionist/billing', { params });
    return response.data?.data || [];
  },

  /**
   * Records consultation payment through the approved front-desk payment workflow.
   */
  async recordPayment(appointmentId, { paymentMethod, amountPaid, transactionReference }) {
    const response = await api.post(`/receptionist/billing/${appointmentId}/pay`, {
      paymentMethod,
      amountPaid,
      transactionReference,
    });
    return response.data?.data;
  },

  /**
   * Fetches real-time operational notifications and alerts.
   */
  async getNotifications() {
    const response = await api.get('/receptionist/notifications');
    return response.data?.data || [];
  },

  // --- Staff Management Operations (Receptionist Operational Administration) ---

  /**
   * Retrieves staff directory with optional search, role, status filters.
   */
  async getStaffList(filters = {}) {
    const params = {};
    if (filters.search) params.search = filters.search;
    if (filters.role && filters.role !== 'ALL') params.role = filters.role;
    if (filters.isActive !== undefined && filters.isActive !== 'ALL') params.isActive = filters.isActive;
    if (filters.status && filters.status !== 'ALL') params.status = filters.status;

    const response = await api.get('/receptionist/staff', { params });
    return response.data?.data || [];
  },

  /**
   * Retrieves single staff member details.
   */
  async getStaffById(id) {
    const response = await api.get(`/receptionist/staff/${id}`);
    return response.data?.data;
  },

  /**
   * Provisions a new hospital staff member (Doctor, Lab Staff, or Receptionist),
   * creates Supabase Auth account with official Login ID, and dispatches Resend invitation.
   */
  async provisionStaff(staffData) {
    const response = await api.post('/receptionist/staff', staffData);
    return response.data?.data;
  },

  /**
   * Updates existing staff profile details.
   */
  async updateStaff(id, staffData) {
    const response = await api.put(`/receptionist/staff/${id}`, staffData);
    return response.data?.data;
  },

  /**
   * Activates or deactivates a staff member's account.
   */
  async updateStaffStatus(id, isActive) {
    const response = await api.patch(`/receptionist/staff/${id}/status`, { isActive });
    return response.data?.data;
  },

  /**
   * Re-dispatches a secure invitation email to an unactivated staff member via Resend.
   */
  async resendStaffInvitation(id) {
    const response = await api.post(`/receptionist/staff/${id}/resend-invitation`);
    return response.data?.data;
  },

  /**
   * Retrieves staff members with pending or dispatched invitations.
   */
  async getStaffInvitations() {
    const response = await api.get('/receptionist/staff/invitations');
    return response.data?.data || [];
  },

  /**
   * Previews a unique official MediSphere Login ID before form submission.
   */
  async generateStaffLoginId(firstName, lastName, role) {
    const response = await api.get('/receptionist/staff/generate-login-id', {
      params: { firstName, lastName, role }
    });
    return response.data?.data?.officialLoginId;
  },

  /**
   * Retrieves administrative staff audit logs.
   */
  async getStaffAuditLogs() {
    const response = await api.get('/receptionist/staff/audit-logs');
    return response.data?.data || [];
  },
};

export default receptionistService;




