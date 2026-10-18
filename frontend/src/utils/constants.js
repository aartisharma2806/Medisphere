/**
 * MediSphere System Constants & Role Definitions
 */

export const USER_ROLES = {
  ADMIN: 'ADMIN',
  DOCTOR: 'DOCTOR',
  PATIENT: 'PATIENT',
  LABORATORY: 'LAB_STAFF',
};

export const ROLE_LABELS = {
  [USER_ROLES.ADMIN]: 'Admin / Receptionist',
  [USER_ROLES.DOCTOR]: 'Doctor',
  [USER_ROLES.PATIENT]: 'Patient',
  [USER_ROLES.LABORATORY]: 'Laboratory Staff',
};

export const ROUTES = {
  HOME: '/',
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  UNAUTHORIZED: '/auth/unauthorized',
  ADMIN_DASHBOARD: '/admin/dashboard',
  DOCTOR_DASHBOARD: '/doctor/dashboard',
  PATIENT_DASHBOARD: '/patient/dashboard',
  LAB_DASHBOARD: '/laboratory/dashboard',
};

export const ROLE_DEFAULT_REDIRECTS = {
  [USER_ROLES.ADMIN]: ROUTES.ADMIN_DASHBOARD,
  [USER_ROLES.DOCTOR]: ROUTES.DOCTOR_DASHBOARD,
  [USER_ROLES.PATIENT]: ROUTES.PATIENT_DASHBOARD,
  [USER_ROLES.LABORATORY]: ROUTES.LAB_DASHBOARD,
};
