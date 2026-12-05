/**
 * Public Demo / Visitor Credentials for exploring MediSphere portals.
 * Never includes ADMIN credentials.
 * Can be disabled via VITE_SHOW_DEMO_CREDENTIALS=false or customized via VITE_DEMO_* env vars.
 */

export const SHOW_DEMO_CREDENTIALS =
  import.meta.env.VITE_SHOW_DEMO_CREDENTIALS !== 'false';

export const DEMO_CREDENTIALS = {
  PATIENT: {
    role: 'PATIENT',
    label: 'Patient Demo',
    email: import.meta.env.VITE_DEMO_PATIENT_EMAIL || 'arjun.demo@gmail.com',
    staffId: null,
    password: import.meta.env.VITE_DEMO_PATIENT_PASSWORD || 'Patient@12345',
  },
  DOCTOR: {
    role: 'DOCTOR',
    label: 'Doctor Demo',
    email: import.meta.env.VITE_DEMO_DOCTOR_EMAIL || 'priya.mehta.doctor@medisphere.com',
    staffId: 'DOC-1001',
    password: import.meta.env.VITE_DEMO_DOCTOR_PASSWORD || 'Doctor@12345',
  },
  RECEPTIONIST: {
    role: 'RECEPTIONIST',
    label: 'Receptionist Demo',
    email: import.meta.env.VITE_DEMO_RECEPTIONIST_EMAIL || 'aarti@medisphere.com',
    staffId: 'REC-1001',
    password: import.meta.env.VITE_DEMO_RECEPTIONIST_PASSWORD || 'Admin@12345',
  },
  LABORATORY_STAFF: {
    role: 'LABORATORY_STAFF',
    label: 'Laboratory Demo',
    email: import.meta.env.VITE_DEMO_LAB_EMAIL || 'kiran.patel.laboratory@medisphere.com',
    staffId: 'LAB-1001',
    password: import.meta.env.VITE_DEMO_LAB_PASSWORD || 'LabTech@12345',
  },
};

export const getDemoCredential = (role) => {
  if (!SHOW_DEMO_CREDENTIALS || !role) return null;
  if (role === 'LAB_STAFF') return DEMO_CREDENTIALS.LABORATORY_STAFF;
  return DEMO_CREDENTIALS[role] || null;
};

