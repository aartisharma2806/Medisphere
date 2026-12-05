import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import receptionistService from '../../services/receptionistService';

const getTodayLocalIso = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getStaffIdPrefixForRole = (role) => {
  if (role === 'LABORATORY_STAFF') return 'LAB';
  if (role === 'RECEPTIONIST') return 'REC';
  return 'DOC';
};

const generateStaffIdForRole = (role) => {
  const prefix = getStaffIdPrefixForRole(role);
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${randomNum}`;
};

const PHONE_REGEX = /^(?=(?:.*\d){7,15})[+0-9\s\-()]{7,20}$/;
const STAFF_ID_REGEX = /^[A-Za-z0-9\-_]{3,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const buildInitialFormData = () => ({
  // Personal Information
  firstName: '',
  middleName: '',
  lastName: '',
  dateOfBirth: '',
  age: '',
  gender: 'Male',
  personalEmail: '',
  phoneNumber: '',
  alternatePhoneNumber: '',
  residentialAddress: '',
  emergencyContactName: '',
  emergencyContactPhone: '',

  // Professional Information
  role: 'DOCTOR',
  staffId: generateStaffIdForRole('DOCTOR'),
  department: 'Cardiology',
  specialization: '',
  qualifications: '',
  yearsOfExperience: '',
  licenseNumber: '',
  joiningDate: getTodayLocalIso(),
  employmentType: 'Full-Time',

  // Role-specific - Doctor
  consultationFee: '500',
  opdStartTime: '09:00',
  opdEndTime: '17:00',
  availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  roomNumber: 'OPD-101',

  // Role-specific - Laboratory Staff
  labSection: 'Hematology',
  technicalCertifications: '',
  labShiftPreference: 'Morning (08:00 - 16:00)',

  // Role-specific - Receptionist
  receptionDesk: 'Main Lobby Desk A',
  receptionShiftTiming: 'Morning (07:00 - 15:00)',
  languagesSpoken: 'English, Hindi',
  primaryResponsibilities: 'Patient Registration & Front Desk',
});

export const AddNewStaffPage = () => {
  const navigate = useNavigate();

  // Form State
  const [formData, setFormData] = useState(buildInitialFormData);

  const [officialLoginId, setOfficialLoginId] = useState('');
  const [isCheckingLoginId, setIsCheckingLoginId] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formErrorDetails, setFormErrorDetails] = useState([]);
  const [successData, setSuccessData] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Departments list
  const departments = [
    'Cardiology',
    'Neurology',
    'Pediatrics',
    'Orthopedics',
    'General Medicine',
    'Dermatology',
    'Pathology & Laboratory',
    'Radiology',
    'Oncology',
    'Front Desk Operations',
    'Admissions & Billing',
    'Emergency & Trauma',
  ];

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // Calculate age automatically whenever date of birth changes (local date parsing avoids UTC shift)
  useEffect(() => {
    if (!formData.dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(formData.dateOfBirth)) {
      setFormData(prev => ({ ...prev, age: '' }));
      return;
    }
    const [year, month, day] = formData.dateOfBirth.split('-').map(Number);
    const dob = new Date(year, month - 1, day);
    if (Number.isNaN(dob.getTime())) {
      setFormData(prev => ({ ...prev, age: '' }));
      return;
    }
    const today = new Date();
    let calculatedAge = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      calculatedAge--;
    }
    setFormData(prev => ({ ...prev, age: calculatedAge >= 0 ? calculatedAge.toString() : '0' }));
  }, [formData.dateOfBirth]);

  // Derive client-side official login ID preview when name or role changes
  useEffect(() => {
    const fn = (formData.firstName || 'first').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const ln = (formData.lastName || 'last').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const roleSlug = formData.role.toLowerCase().replace('_', '');
    setOfficialLoginId(`${fn || 'first'}.${ln || 'last'}.${roleSlug}@medisphere.com`);
  }, [formData.firstName, formData.lastName, formData.role]);

  // Handler for text inputs (updates auto-generated staffId prefix when role changes)
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'role') {
      setFormData(prev => {
        const shouldReplacePrefix = !prev.staffId.trim() || /^(DOC|LAB|REC)-\d{4}$/i.test(prev.staffId.trim());
        const nextStaffId = shouldReplacePrefix
          ? generateStaffIdForRole(value)
          : prev.staffId;
        return { ...prev, role: value, staffId: nextStaffId };
      });
      return;
    }
    setFormData(prev => ({ ...prev, [name]: name === 'staffId' ? value.toUpperCase() : value }));
  };

  // Day toggle handler for doctors
  const handleDayToggle = (day) => {
    setFormData(prev => {
      const exists = prev.availableDays.includes(day);
      const updated = exists
        ? prev.availableDays.filter(d => d !== day)
        : [...prev.availableDays, day];
      return { ...prev, availableDays: updated };
    });
  };

  // Check / regenerate unique login ID via backend
  const handleRegenerateLoginId = async () => {
    if (!formData.firstName || !formData.lastName) {
      setFormError('Please enter both First Name and Last Name first.');
      setFormErrorDetails([]);
      return;
    }
    setIsCheckingLoginId(true);
    setFormError('');
    setFormErrorDetails([]);
    try {
      const generatedId = await receptionistService.generateStaffLoginId(
        formData.firstName,
        formData.lastName,
        formData.role
      );
      if (generatedId) {
        setOfficialLoginId(generatedId);
      }
    } catch (err) {
      console.warn('Backend login ID check failed, keeping preview:', err);
    } finally {
      setIsCheckingLoginId(false);
    }
  };

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormErrorDetails([]);

    const firstName = formData.firstName.trim();
    const middleName = formData.middleName.trim();
    const lastName = formData.lastName.trim();
    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');
    const email = formData.personalEmail.trim().toLowerCase();
    const phoneNumber = formData.phoneNumber.trim();
    const altPhoneNumber = formData.alternatePhoneNumber.trim();
    const emergencyPhone = formData.emergencyContactPhone.trim();
    const staffId = formData.staffId.trim().toUpperCase();
    const specialization = formData.specialization.trim();

    const validationIssues = [];
    if (!firstName || !lastName || fullName.length < 2) {
      validationIssues.push('First Name and Last Name are required.');
    }
    if (!formData.dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(formData.dateOfBirth)) {
      validationIssues.push('Date of Birth is required in YYYY-MM-DD format.');
    } else if (formData.age === '' || Number.parseInt(formData.age, 10) < 18) {
      validationIssues.push('Staff member must be at least 18 years old.');
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      validationIssues.push('Please enter a valid Personal Email Address.');
    }
    if (!phoneNumber || !PHONE_REGEX.test(phoneNumber)) {
      validationIssues.push('Phone Number must contain 7 to 15 digits (valid format, e.g. +91 9876543210).');
    }
    if (altPhoneNumber && !PHONE_REGEX.test(altPhoneNumber)) {
      validationIssues.push('Alternate Phone Number must contain 7 to 15 digits when provided.');
    }
    if (emergencyPhone && !PHONE_REGEX.test(emergencyPhone)) {
      validationIssues.push('Emergency Contact Phone must contain 7 to 15 digits when provided.');
    }
    if (!staffId || !STAFF_ID_REGEX.test(staffId)) {
      validationIssues.push('Staff ID must be 3-20 alphanumeric characters, hyphens, or underscores (e.g., DOC-1001).');
    }
    if (!formData.department || formData.department.trim().length < 2) {
      validationIssues.push('Department is required.');
    }
    if (!specialization) {
      validationIssues.push('Specialization is required.');
    }
    if (!formData.joiningDate || !/^\d{4}-\d{2}-\d{2}$/.test(formData.joiningDate)) {
      validationIssues.push('Joining Date is required in YYYY-MM-DD format.');
    }
    if (formData.yearsOfExperience !== '') {
      const exp = Number.parseInt(formData.yearsOfExperience, 10);
      if (Number.isNaN(exp) || exp < 0 || exp > 70) {
        validationIssues.push('Years of experience must be between 0 and 70.');
      }
    }
    if (formData.role === 'DOCTOR' && formData.consultationFee !== '') {
      const fee = Number(formData.consultationFee);
      if (Number.isNaN(fee) || fee < 0) {
        validationIssues.push('Consultation fee cannot be negative.');
      }
    }
    if (formData.role === 'ADMIN' || formData.role === 'SUPER_ADMIN') {
      validationIssues.push('Security violation: Creating administrator accounts is strictly prohibited.');
    }

    if (validationIssues.length > 0) {
      setFormError('Please correct the highlighted validation errors before submitting:');
      setFormErrorDetails(validationIssues);
      return;
    }

    setIsSubmitting(true);

    try {
      const emergencyContact = [
        formData.emergencyContactName.trim(),
        emergencyPhone,
      ].filter(Boolean).join(' - ').slice(0, 150);

      const doctorScheduleSummary = formData.role === 'DOCTOR'
        ? [
            `${formData.opdStartTime} - ${formData.opdEndTime}`,
            formData.roomNumber.trim() ? `Room ${formData.roomNumber.trim()}` : '',
          ].filter(Boolean).join(' | ').slice(0, 120)
        : undefined;

      const labResponsibilities = formData.role === 'LABORATORY_STAFF'
        ? [
            formData.labSection.trim(),
            formData.technicalCertifications.trim() ? `Certs: ${formData.technicalCertifications.trim()}` : '',
          ].filter(Boolean).join(' | ').slice(0, 200)
        : undefined;

      const workShift = formData.role === 'RECEPTIONIST'
        ? (formData.receptionShiftTiming.trim() || undefined)
        : formData.role === 'LABORATORY_STAFF'
        ? (formData.labShiftPreference.trim() || undefined)
        : undefined;

      const extraMetadataParts = [];
      if (formData.role === 'DOCTOR' && formData.availableDays.length > 0) {
        extraMetadataParts.push(`Days: ${formData.availableDays.join(', ')}`);
      }
      if (formData.role === 'RECEPTIONIST') {
        if (formData.receptionDesk.trim()) extraMetadataParts.push(`Desk: ${formData.receptionDesk.trim()}`);
        if (formData.languagesSpoken.trim()) extraMetadataParts.push(`Languages: ${formData.languagesSpoken.trim()}`);
        if (formData.primaryResponsibilities.trim()) extraMetadataParts.push(`Duties: ${formData.primaryResponsibilities.trim()}`);
      }
      if (formData.employmentType) {
        extraMetadataParts.push(`Type: ${formData.employmentType}`);
      }
      const notes = extraMetadataParts.join(' | ').slice(0, 250) || undefined;

      const parsedAge = formData.age !== '' ? Number.parseInt(formData.age, 10) : undefined;
      const parsedExperience = formData.yearsOfExperience !== '' ? Number.parseInt(formData.yearsOfExperience, 10) : undefined;
      const parsedFee = formData.role === 'DOCTOR' && formData.consultationFee !== '' ? Number(formData.consultationFee) : undefined;

      const payload = {
        firstName,
        middleName: middleName || undefined,
        lastName,
        fullName,
        dateOfBirth: formData.dateOfBirth || undefined,
        age: Number.isInteger(parsedAge) ? parsedAge : undefined,
        gender: formData.gender || undefined,
        email,
        phoneNumber,
        alternatePhoneNumber: altPhoneNumber || undefined,
        residentialAddress: formData.residentialAddress.trim() || undefined,
        emergencyContact: emergencyContact || undefined,

        staffId,
        department: formData.department.trim(),
        role: formData.role,
        specialization,
        qualifications: formData.qualifications.trim() || undefined,
        yearsOfExperience: Number.isInteger(parsedExperience) ? parsedExperience : undefined,
        licenseNumber: formData.licenseNumber.trim() || undefined,
        joiningDate: formData.joiningDate || undefined,
        employmentType: formData.employmentType || undefined,

        consultationFee: parsedFee !== undefined && !Number.isNaN(parsedFee) ? parsedFee : undefined,
        consultationTimings: doctorScheduleSummary || undefined,
        labResponsibilities: labResponsibilities || undefined,
        workShift,
        officialLoginId: officialLoginId && EMAIL_REGEX.test(officialLoginId.trim()) ? officialLoginId.trim().toLowerCase() : undefined,
        notes,
      };

      const result = await receptionistService.provisionStaff(payload);
      setSuccessData(result);
    } catch (err) {
      console.error('[MediSphere] Staff provisioning failed:', err);
      const data = err.response?.data;
      const details = Array.isArray(data?.details) ? data.details : [];
      const msg = data?.message || data?.error || err.message || 'Failed to create staff member.';
      setFormError(msg);
      setFormErrorDetails(details);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLink = (link) => {
    if (!link) return;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleResetForm = () => {
    setSuccessData(null);
    setFormError('');
    setFormErrorDetails([]);
    setFormData(buildInitialFormData());
  };

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Top Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: '1rem',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '1.25rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <Link to="/receptionist/staff" style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textDecoration: 'none' }}>
              Staff Administration
            </Link>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>/</span>
            <span style={{ color: 'var(--primary-700)', fontSize: '0.85rem', fontWeight: 600 }}>Add New Staff</span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
            Hospital Staff Registration
          </h1>
          <p style={{ margin: '0.35rem 0 0', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Provision verified medical personnel, allocate official login identifiers, and dispatch automated onboarding invitations.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/receptionist/staff">
            <Button variant="outline">View All Staff</Button>
          </Link>
        </div>
      </div>

      {/* Prohibited Security Notice */}
      <div style={{
        padding: '0.875rem 1.25rem',
        borderRadius: 'var(--radius-md)',
        backgroundColor: '#eff6ff',
        border: '1px solid #bfdbfe',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        fontSize: '0.875rem',
        color: '#1e40af'
      }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <polyline points="9 12 11 14 15 10" />
        </svg>
        <div>
          <strong>Role Governance Protocol:</strong> As Front Desk Operational Administrator, you can provision verified <strong>Doctor</strong>, <strong>Laboratory Staff</strong>, and <strong>Receptionist</strong> accounts. Creation of Administrator accounts is strictly prohibited.
        </div>
      </div>

      {/* Error Alert */}
      {formError && (
        <div style={{
          padding: '1rem 1.25rem',
          borderRadius: 'var(--radius-md)',
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#991b1b',
          fontSize: '0.9rem',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '0.75rem'
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: '0.1rem' }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div>
            <div style={{ fontWeight: 700 }}>{formError}</div>
            {formErrorDetails.length > 0 && (
              <ul style={{ margin: '0.45rem 0 0', paddingLeft: '1.25rem', fontSize: '0.85rem' }}>
                {formErrorDetails.map((detail, idx) => (
                  <li key={idx}>{detail}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Success Modal / State */}
      {successData && (
        <Card style={{
          border: '2px solid #86efac',
          backgroundColor: '#f0fdf4',
          padding: '2rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.25rem' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: '#dcfce7',
              color: '#16a34a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>

            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: '0 0 0.5rem', color: '#14532d' }}>
                Hospital Staff Account Provisioned Successfully!
              </h2>
              <p style={{ margin: '0 0 1.25rem', color: '#166534', fontSize: '0.95rem' }}>
                Official profile created and synchronized across Supabase Auth and Spring Boot.
              </p>

              {/* Summary Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1rem',
                backgroundColor: '#ffffff',
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid #bbf7d0',
                marginBottom: '1.25rem'
              }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Staff ID
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#166534', fontFamily: 'monospace' }}>
                    {successData.staffId}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Full Name & Role
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {successData.fullName} ({successData.role})
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Official Login ID
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary-700)', fontFamily: 'monospace' }}>
                    {successData.staffLoginId || successData.email}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Personal Email
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {successData.personalEmail || formData.personalEmail}
                  </div>
                </div>
              </div>

              {/* Delivery Note / Dev Mode Status */}
              <div style={{
                backgroundColor: '#fefce8',
                border: '1px solid #fef08a',
                padding: '1rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                color: '#854d0e',
                fontSize: '0.9rem',
                marginBottom: '1.5rem'
              }}>
                <div style={{ fontWeight: 700, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                  Email Invitation Status:
                </div>
                <div>{successData.invitationDeliveryNote || 'Invitation email dispatched to registered personal address.'}</div>
                {successData.invitationLink && (
                  <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Password Setup Link:</span>
                    <input
                      type="text"
                      readOnly
                      value={successData.invitationLink}
                      style={{
                        flex: 1,
                        minWidth: '240px',
                        padding: '0.35rem 0.6rem',
                        fontSize: '0.8rem',
                        fontFamily: 'monospace',
                        borderRadius: '4px',
                        border: '1px solid #fef08a',
                        backgroundColor: '#ffffff'
                      }}
                    />
                    <Button
                      size="small"
                      variant="outline"
                      onClick={() => handleCopyLink(successData.invitationLink)}
                    >
                      {copiedLink ? 'Copied!' : 'Copy Link'}
                    </Button>
                  </div>
                )}
              </div>

              {/* Post-creation Actions */}
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <Link to="/receptionist/staff">
                  <Button variant="primary">Go to Staff Directory</Button>
                </Link>
                <Button variant="outline" onClick={handleResetForm}>
                  Provision Another Staff Member
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Main Registration Form */}
      {!successData && (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Section 1: Personal Information */}
          <Card>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              borderBottom: '1px solid var(--border-color)',
              paddingBottom: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: 'var(--primary-100)',
                color: 'var(--primary-700)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700
              }}>
                1
              </div>
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>Personal Information</h2>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Candidate personal records, identification, and emergency contact details.
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  First Name <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="text"
                  name="firstName"
                  required
                  placeholder="e.g. Rahul"
                  value={formData.firstName}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Middle Name
                </label>
                <input
                  type="text"
                  name="middleName"
                  placeholder="e.g. Kumar"
                  value={formData.middleName}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Last Name <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="text"
                  name="lastName"
                  required
                  placeholder="e.g. Verma"
                  value={formData.lastName}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Date of Birth <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="date"
                  name="dateOfBirth"
                  required
                  max={getTodayLocalIso()}
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Age (Years)
                </label>
                <input
                  type="text"
                  name="age"
                  readOnly
                  placeholder="Auto-calculated from DOB"
                  value={formData.age ? `${formData.age} years` : ''}
                  style={{ ...inputStyle, backgroundColor: 'var(--bg-secondary)', cursor: 'not-allowed' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Gender <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  style={inputStyle}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Personal Email Address <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="email"
                  name="personalEmail"
                  required
                  placeholder="e.g. rahul.verma@gmail.com"
                  value={formData.personalEmail}
                  onChange={handleChange}
                  style={inputStyle}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                  Official invitation & password setup link will be delivered here via Resend.
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Phone Number <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="tel"
                  name="phoneNumber"
                  required
                  placeholder="e.g. +91 9876543210"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Alternate Phone Number
                </label>
                <input
                  type="tel"
                  name="alternatePhoneNumber"
                  placeholder="e.g. +91 9123456789"
                  value={formData.alternatePhoneNumber}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Residential Address
                </label>
                <textarea
                  name="residentialAddress"
                  rows={2}
                  placeholder="Street address, City, State, Postal code"
                  value={formData.residentialAddress}
                  onChange={handleChange}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Emergency Contact Name
                </label>
                <input
                  type="text"
                  name="emergencyContactName"
                  placeholder="e.g. Anjali Verma (Spouse)"
                  value={formData.emergencyContactName}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Emergency Contact Phone
                </label>
                <input
                  type="tel"
                  name="emergencyContactPhone"
                  placeholder="e.g. +91 9811223344"
                  value={formData.emergencyContactPhone}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>
            </div>
          </Card>

          {/* Section 2: Professional Information */}
          <Card>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              borderBottom: '1px solid var(--border-color)',
              paddingBottom: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: 'var(--primary-100)',
                color: 'var(--primary-700)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700
              }}>
                2
              </div>
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>Professional Credentials</h2>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Assign hospital role, department, clinical specialization, and qualifications.
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Hospital Role <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  style={{ ...inputStyle, fontWeight: 700, borderColor: 'var(--primary-500)' }}
                >
                  <option value="DOCTOR">Doctor (Physician / Specialist)</option>
                  <option value="LABORATORY_STAFF">Laboratory Staff (Technician / Biochemist)</option>
                  <option value="RECEPTIONIST">Receptionist (Front Desk Operations)</option>
                </select>
                <span style={{ fontSize: '0.75rem', color: '#15803d', marginTop: '0.25rem', display: 'block', fontWeight: 600 }}>
                  ✓ Standard Operational Hospital Roles
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Staff ID <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    name="staffId"
                    required
                    placeholder="e.g. DOC-1001"
                    value={formData.staffId}
                    onChange={handleChange}
                    style={{ ...inputStyle, fontFamily: 'monospace', fontWeight: 700 }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="small"
                    onClick={() => setFormData(prev => ({ ...prev, staffId: generateStaffIdForRole(prev.role) }))}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    New ID
                  </Button>
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                  3-20 alphanumeric chars (DOC-, LAB-, REC- prefix)
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Department <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  style={inputStyle}
                >
                  {departments.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Specialization <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="text"
                  name="specialization"
                  required
                  placeholder={
                    formData.role === 'DOCTOR'
                      ? 'e.g. Interventional Cardiology'
                      : formData.role === 'LABORATORY_STAFF'
                      ? 'e.g. Clinical Biochemistry'
                      : 'e.g. Patient In-take & Billing'
                  }
                  value={formData.specialization}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Qualifications / Degrees
                </label>
                <input
                  type="text"
                  name="qualifications"
                  placeholder="e.g. MBBS, MD (Cardiology)"
                  value={formData.qualifications}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Years of Experience
                </label>
                <input
                  type="number"
                  name="yearsOfExperience"
                  min="0"
                  max="60"
                  placeholder="e.g. 8"
                  value={formData.yearsOfExperience}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Medical Council / License No.
                </label>
                <input
                  type="text"
                  name="licenseNumber"
                  placeholder="e.g. MCI-2024-88912"
                  value={formData.licenseNumber}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Joining Date <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="date"
                  name="joiningDate"
                  required
                  value={formData.joiningDate}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Employment Type
                </label>
                <select
                  name="employmentType"
                  value={formData.employmentType}
                  onChange={handleChange}
                  style={inputStyle}
                >
                  <option value="Full-Time">Full-Time</option>
                  <option value="Part-Time">Part-Time</option>
                  <option value="Visiting Consultant">Visiting Consultant</option>
                  <option value="On-Call Emergency">On-Call Emergency</option>
                </select>
              </div>
            </div>
          </Card>

          {/* Section 3: Dynamic Role-Specific Fields */}
          <Card>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              borderBottom: '1px solid var(--border-color)',
              paddingBottom: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: 'var(--primary-100)',
                color: 'var(--primary-700)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700
              }}>
                3
              </div>
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                  Role-Specific Configuration: {formData.role}
                </h2>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Tailored operational parameters according to job profile.
                </div>
              </div>
            </div>

            {/* DOCTOR SPECIFIC */}
            {formData.role === 'DOCTOR' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Consultation Fee (₹ INR) <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="number"
                    name="consultationFee"
                    min="0"
                    step="50"
                    required
                    placeholder="e.g. 500"
                    value={formData.consultationFee}
                    onChange={handleChange}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Consultation Cabin / Room No.
                  </label>
                  <input
                    type="text"
                    name="roomNumber"
                    placeholder="e.g. OPD Room 204"
                    value={formData.roomNumber}
                    onChange={handleChange}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    OPD Shift Hours
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="time"
                      name="opdStartTime"
                      value={formData.opdStartTime}
                      onChange={handleChange}
                      style={{ ...inputStyle, width: '130px' }}
                    />
                    <span style={{ color: 'var(--text-muted)' }}>to</span>
                    <input
                      type="time"
                      name="opdEndTime"
                      value={formData.opdEndTime}
                      onChange={handleChange}
                      style={{ ...inputStyle, width: '130px' }}
                    />
                  </div>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                    Available Days of Week
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {daysOfWeek.map(day => {
                      const selected = formData.availableDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => handleDayToggle(day)}
                          style={{
                            padding: '0.45rem 0.85rem',
                            borderRadius: '9999px',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            border: selected ? '1px solid var(--primary-600)' : '1px solid var(--border-color)',
                            backgroundColor: selected ? 'var(--primary-600)' : 'var(--bg-surface)',
                            color: selected ? '#ffffff' : 'var(--text-secondary)',
                            cursor: 'pointer',
                            transition: 'var(--transition)'
                          }}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* LABORATORY STAFF SPECIFIC */}
            {formData.role === 'LABORATORY_STAFF' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Assigned Laboratory Section
                  </label>
                  <select
                    name="labSection"
                    value={formData.labSection}
                    onChange={handleChange}
                    style={inputStyle}
                  >
                    <option value="Hematology">Hematology & Complete Blood Count</option>
                    <option value="Biochemistry">Clinical Biochemistry & Enzymes</option>
                    <option value="Microbiology">Microbiology & Serology</option>
                    <option value="Histopathology">Histopathology & Cytology</option>
                    <option value="Immunology">Immunology & Viral Testing</option>
                    <option value="Urinalysis">Clinical Microscopy & Urinalysis</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Shift Schedule Preference
                  </label>
                  <select
                    name="labShiftPreference"
                    value={formData.labShiftPreference}
                    onChange={handleChange}
                    style={inputStyle}
                  >
                    <option value="Morning (08:00 - 16:00)">Morning (08:00 - 16:00)</option>
                    <option value="Evening (14:00 - 22:00)">Evening (14:00 - 22:00)</option>
                    <option value="Night (22:00 - 06:00)">Night (22:00 - 06:00)</option>
                    <option value="Rotational">Rotational Shifts</option>
                  </select>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Laboratory Certifications & Competencies
                  </label>
                  <input
                    type="text"
                    name="technicalCertifications"
                    placeholder="e.g. NABL Internal Auditor, Automated Analyzer Trained, ISO 15189"
                    value={formData.technicalCertifications}
                    onChange={handleChange}
                    style={inputStyle}
                  />
                </div>
              </div>
            )}

            {/* RECEPTIONIST SPECIFIC */}
            {formData.role === 'RECEPTIONIST' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Assigned Desk / Station
                  </label>
                  <select
                    name="receptionDesk"
                    value={formData.receptionDesk}
                    onChange={handleChange}
                    style={inputStyle}
                  >
                    <option value="Main Lobby Desk A">Main Lobby Desk A</option>
                    <option value="OPD Front Counter">OPD Front Counter (Floor 1)</option>
                    <option value="Emergency Admission Desk">Emergency Admission Desk (Ground Floor)</option>
                    <option value="Discharge & Billing Desk">Discharge & Billing Desk</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Assigned Shift Timing
                  </label>
                  <select
                    name="receptionShiftTiming"
                    value={formData.receptionShiftTiming}
                    onChange={handleChange}
                    style={inputStyle}
                  >
                    <option value="Morning (07:00 - 15:00)">Morning (07:00 - 15:00)</option>
                    <option value="Evening (14:00 - 22:00)">Evening (14:00 - 22:00)</option>
                    <option value="Night (22:00 - 07:00)">Night (22:00 - 07:00)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Languages Spoken
                  </label>
                  <input
                    type="text"
                    name="languagesSpoken"
                    placeholder="e.g. English, Hindi, Bengali"
                    value={formData.languagesSpoken}
                    onChange={handleChange}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Primary Operational Area
                  </label>
                  <input
                    type="text"
                    name="primaryResponsibilities"
                    placeholder="e.g. Patient In-take, Scheduling & Token Dispensing"
                    value={formData.primaryResponsibilities}
                    onChange={handleChange}
                    style={inputStyle}
                  />
                </div>
              </div>
            )}
          </Card>

          {/* Section 4: Official Login ID Generation Preview */}
          <Card style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #cbd5e1'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              borderBottom: '1px solid var(--border-color)',
              paddingBottom: '1rem',
              marginBottom: '1.25rem'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: '#e0e7ff',
                color: '#4338ca',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700
              }}>
                4
              </div>
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                  Generated Official MediSphere Login ID
                </h2>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Standardized hospital identity formatted as <code>firstname.lastname.role@medisphere.com</code>.
                </div>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
              backgroundColor: '#ffffff',
              padding: '1.25rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)'
            }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                  Official Login Identifier (Preview)
                </div>
                <div style={{
                  fontSize: '1.2rem',
                  fontWeight: 800,
                  color: 'var(--primary-700)',
                  fontFamily: 'monospace',
                  letterSpacing: '0.02em'
                }}>
                  {officialLoginId}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Staff member will use this official ID to sign in across all MediSphere workspaces.
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="small"
                onClick={handleRegenerateLoginId}
                disabled={isCheckingLoginId}
              >
                {isCheckingLoginId ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <LoadingSpinner size="small" /> Checking Availability...
                  </span>
                ) : (
                  'Check Uniqueness / Refresh'
                )}
              </Button>
            </div>
          </Card>

          {/* Form Actions */}
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: '1rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-color)'
          }}>
            <Link to="/receptionist/staff">
              <Button type="button" variant="outline" disabled={isSubmitting}>
                Cancel
              </Button>
            </Link>

            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              style={{ minWidth: '220px' }}
            >
              {isSubmitting ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <LoadingSpinner size="small" color="#ffffff" /> Provisioning & Sending Invite...
                </span>
              ) : (
                'Provision Staff & Send Invitation'
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};

const inputStyle = {
  width: '100%',
  padding: '0.625rem 0.875rem',
  fontSize: '0.9rem',
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--border-color)',
  backgroundColor: 'var(--bg-surface)',
  color: 'var(--text-primary)',
  boxSizing: 'border-box',
  outline: 'none',
  transition: 'border-color 0.2s',
};

export default AddNewStaffPage;
