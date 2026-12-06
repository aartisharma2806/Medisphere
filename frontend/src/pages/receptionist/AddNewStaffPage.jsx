import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import ToastBanner from '../../components/common/ToastBanner';
import { CheckCircleIcon, UsersIcon } from '../../components/common/Icons';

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

const DEPARTMENTS = [
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'Orthopedics',
  'General Medicine',
  'Dermatology',
  'Pathology & Laboratory',
  'Radiology',
  'Emergency & OPD',
  'Administration & Reception',
];

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const buildInitialFormData = () => ({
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
  role: 'DOCTOR',
  staffId: generateStaffIdForRole('DOCTOR'),
  department: 'Cardiology',
  specialization: '',
  qualifications: '',
  yearsOfExperience: '',
  licenseNumber: '',
  joiningDate: getTodayLocalIso(),
  employmentType: 'Full-Time',
  consultationFee: '500',
  opdStartTime: '09:00',
  opdEndTime: '17:00',
  availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  roomNumber: 'OPD-101',
  labSection: 'Hematology',
  technicalCertifications: '',
  labShiftPreference: 'Morning (08:00 - 16:00)',
  receptionDesk: 'Main Lobby Desk A',
  receptionShiftTiming: 'Morning (07:00 - 15:00)',
  languagesSpoken: 'English, Hindi',
  primaryResponsibilities: 'Patient Registration & Front Desk',
});

export const AddNewStaffPage = () => {
  const [formData, setFormData] = useState(buildInitialFormData);
  const [officialLoginId, setOfficialLoginId] = useState('');
  const [isCheckingLoginId, setIsCheckingLoginId] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formErrorDetails, setFormErrorDetails] = useState([]);
  const [successData, setSuccessData] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!formData.dateOfBirth) {
      setFormData((prev) => ({ ...prev, age: '' }));
      return;
    }
    const dob = new Date(formData.dateOfBirth);
    if (Number.isNaN(dob.getTime())) {
      setFormData((prev) => ({ ...prev, age: '' }));
      return;
    }
    const today = new Date();
    let calculatedAge = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      calculatedAge -= 1;
    }
    setFormData((prev) => ({ ...prev, age: calculatedAge >= 0 ? String(calculatedAge) : '0' }));
  }, [formData.dateOfBirth]);

  useEffect(() => {
    const fn = (formData.firstName || 'first').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const ln = (formData.lastName || 'last').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const roleSlug = formData.role.toLowerCase().replace('_', '');
    setOfficialLoginId(`${fn || 'first'}.${ln || 'last'}.${roleSlug}@medisphere.com`);
  }, [formData.firstName, formData.lastName, formData.role]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'role') {
      setFormData((prev) => {
        const shouldReplacePrefix = !prev.staffId.trim() || /^(DOC|LAB|REC)-\d{4}$/i.test(prev.staffId.trim());
        const nextStaffId = shouldReplacePrefix ? generateStaffIdForRole(value) : prev.staffId;
        return { ...prev, role: value, staffId: nextStaffId };
      });
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: name === 'staffId' ? value.toUpperCase() : value }));
  };

  const handleDayToggle = (day) => {
    setFormData((prev) => {
      const exists = prev.availableDays.includes(day);
      return {
        ...prev,
        availableDays: exists ? prev.availableDays.filter((d) => d !== day) : [...prev.availableDays, day],
      };
    });
  };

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
      if (generatedId) setOfficialLoginId(generatedId);
    } catch {
      // keep preview if generator endpoint returns validation notice
    } finally {
      setIsCheckingLoginId(false);
    }
  };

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

    const issues = [];
    if (!firstName || !lastName || fullName.length < 2) issues.push('First Name and Last Name are required.');
    if (!formData.dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(formData.dateOfBirth)) {
      issues.push('Date of Birth is required in YYYY-MM-DD format.');
    } else if (formData.age === '' || Number.parseInt(formData.age, 10) < 18) {
      issues.push('Staff member must be at least 18 years old.');
    }
    if (!email || !EMAIL_REGEX.test(email)) issues.push('Please enter a valid Personal Email Address.');
    if (!phoneNumber || !PHONE_REGEX.test(phoneNumber)) issues.push('Phone Number must contain 7 to 15 digits.');
    if (altPhoneNumber && !PHONE_REGEX.test(altPhoneNumber)) issues.push('Alternate Phone Number must contain 7 to 15 digits.');
    if (emergencyPhone && !PHONE_REGEX.test(emergencyPhone)) issues.push('Emergency Contact Phone must contain 7 to 15 digits.');
    if (!staffId || !STAFF_ID_REGEX.test(staffId)) issues.push('Staff ID must be 3–20 alphanumeric, hyphen, or underscore characters.');
    if (!formData.department || formData.department.trim().length < 2) issues.push('Department is required.');
    if (!specialization) issues.push('Specialization / Role Title is required.');
    if (!formData.joiningDate || !/^\d{4}-\d{2}-\d{2}$/.test(formData.joiningDate)) issues.push('Joining Date is required.');
    if (formData.yearsOfExperience !== '') {
      const exp = Number.parseInt(formData.yearsOfExperience, 10);
      if (Number.isNaN(exp) || exp < 0 || exp > 70) issues.push('Years of experience must be between 0 and 70.');
    }
    if (formData.role === 'DOCTOR' && formData.consultationFee !== '') {
      const fee = Number(formData.consultationFee);
      if (Number.isNaN(fee) || fee < 0) issues.push('Consultation fee cannot be negative.');
    }
    if (formData.role === 'ADMIN' || formData.role === 'SUPER_ADMIN') {
      issues.push('Creating administrator accounts is not permitted.');
    }

    if (issues.length > 0) {
      setFormError('Please resolve the validation errors before provisioning:');
      setFormErrorDetails(issues);
      return;
    }

    setIsSubmitting(true);
    try {
      const emergencyContact = [formData.emergencyContactName.trim(), emergencyPhone]
        .filter(Boolean)
        .join(' - ')
        .slice(0, 150);

      const doctorScheduleSummary =
        formData.role === 'DOCTOR'
          ? [
              `${formData.opdStartTime} - ${formData.opdEndTime}`,
              formData.roomNumber.trim() ? `Room ${formData.roomNumber.trim()}` : '',
            ]
              .filter(Boolean)
              .join(' | ')
              .slice(0, 120)
          : undefined;

      const labResponsibilities =
        formData.role === 'LABORATORY_STAFF'
          ? [
              formData.labSection.trim(),
              formData.technicalCertifications.trim() ? `Certs: ${formData.technicalCertifications.trim()}` : '',
            ]
              .filter(Boolean)
              .join(' | ')
              .slice(0, 200)
          : undefined;

      const workShift =
        formData.role === 'RECEPTIONIST'
          ? formData.receptionShiftTiming.trim() || undefined
          : formData.role === 'LABORATORY_STAFF'
            ? formData.labShiftPreference.trim() || undefined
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
      if (formData.employmentType) extraMetadataParts.push(`Type: ${formData.employmentType}`);
      const notes = extraMetadataParts.join(' | ').slice(0, 250) || undefined;

      const parsedAge = formData.age !== '' ? Number.parseInt(formData.age, 10) : undefined;
      const parsedExp = formData.yearsOfExperience !== '' ? Number.parseInt(formData.yearsOfExperience, 10) : undefined;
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
        yearsOfExperience: Number.isInteger(parsedExp) ? parsedExp : undefined,
        licenseNumber: formData.licenseNumber.trim() || undefined,
        joiningDate: formData.joiningDate || undefined,
        employmentType: formData.employmentType || undefined,
        consultationFee: parsedFee !== undefined && !Number.isNaN(parsedFee) ? parsedFee : undefined,
        consultationTimings: doctorScheduleSummary || undefined,
        labResponsibilities: labResponsibilities || undefined,
        workShift,
        officialLoginId:
          officialLoginId && EMAIL_REGEX.test(officialLoginId.trim())
            ? officialLoginId.trim().toLowerCase()
            : undefined,
        notes,
      };

      const result = await receptionistService.provisionStaff(payload);
      setSuccessData(result);
    } catch (err) {
      const data = err.response?.data;
      setFormError(data?.message || data?.error || err.message || 'Failed to provision staff member.');
      setFormErrorDetails(Array.isArray(data?.details) ? data.details : []);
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
    <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
      <PageHeader
        title="Provision Hospital Staff Member"
        subtitle="Create verified Doctor, Laboratory Staff, or Receptionist accounts with automated credential setup."
        actions={
          <Link to="/receptionist/staff">
            <Button variant="secondary" size="sm">
              <UsersIcon size={15} />
              Staff Directory
            </Button>
          </Link>
        }
      />

      {successData ? (
        <Card style={{ border: '1px solid #99F6E4', backgroundColor: '#F0FDFA' }}>
          <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#CCFBF1',
                color: 'var(--primary-800)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <CheckCircleIcon size={26} />
            </div>

            <div style={{ flex: 1, minWidth: '240px' }}>
              <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.3rem', fontWeight: 800, color: 'var(--primary-900)' }}>
                Staff Account Provisioned Successfully
              </h2>
              <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Official profile synchronized across authentication and clinical role directories.
              </p>

              <div
                className="ms-form-grid-2"
                style={{
                  gap: '1rem',
                  backgroundColor: '#FFFFFF',
                  padding: '1.15rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid #CCFBF1',
                  marginBottom: '1.15rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Staff ID</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary-800)', fontFamily: 'monospace' }}>
                    {successData.staffId}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Full Name & Role</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {successData.fullName} ({successData.role})
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Official Login ID</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary-700)', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                    {successData.staffLoginId || successData.email}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Personal Email</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)', wordBreak: 'break-all' }}>
                    {successData.personalEmail || formData.personalEmail}
                  </div>
                </div>
              </div>

              <div className="alert alert-warning" style={{ marginBottom: '1.25rem', flexDirection: 'column', alignItems: 'flex-start' }}>
                <strong>Email Invitation Status:</strong>
                <span>{successData.invitationDeliveryNote || 'Invitation dispatched to registered email.'}</span>
                {successData.invitationLink && (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', width: '100%', marginTop: '0.45rem' }}>
                    <input
                      type="text"
                      readOnly
                      className="form-input"
                      value={successData.invitationLink}
                      style={{ flex: 1, minWidth: '220px', fontFamily: 'monospace', fontSize: '0.8rem' }}
                    />
                    <Button variant="secondary" size="sm" onClick={() => handleCopyLink(successData.invitationLink)}>
                      {copiedLink ? 'Copied' : 'Copy Setup Link'}
                    </Button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <Link to="/receptionist/staff">
                  <Button variant="primary">Go to Staff Directory</Button>
                </Link>
                <Button variant="outline" onClick={handleResetForm}>
                  Provision Another Member
                </Button>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <form onSubmit={handleSubmit}>
          {formError && (
            <div style={{ marginBottom: '1.25rem' }}>
              <ToastBanner
                type="error"
                title="Validation / Provisioning Error"
                message={
                  formErrorDetails.length > 0
                    ? `${formError} ${formErrorDetails.join(' ')}`
                    : formError
                }
                onClose={() => setFormError('')}
              />
            </div>
          )}

          <fieldset disabled={isSubmitting} style={{ border: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Section 1: Personal Details */}
            <Card title="1. Personal Information" subtitle="Identity and emergency contact metadata.">
              <div className="ms-form-grid-3" style={{ marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-fn" className="form-label">First Name *</label>
                  <input id="st-fn" name="firstName" type="text" className="form-input" required value={formData.firstName} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-mn" className="form-label">Middle Name</label>
                  <input id="st-mn" name="middleName" type="text" className="form-input" value={formData.middleName} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-ln" className="form-label">Last Name *</label>
                  <input id="st-ln" name="lastName" type="text" className="form-input" required value={formData.lastName} onChange={handleChange} />
                </div>
              </div>

              <div className="ms-form-grid-3" style={{ marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-dob" className="form-label">Date of Birth *</label>
                  <input id="st-dob" name="dateOfBirth" type="date" className="form-input" required value={formData.dateOfBirth} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-age" className="form-label">Age (Auto-calculated)</label>
                  <input id="st-age" name="age" type="text" className="form-input" readOnly value={formData.age ? `${formData.age} years` : ''} placeholder="—" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-gender" className="form-label">Gender *</label>
                  <select id="st-gender" name="gender" className="form-select" value={formData.gender} onChange={handleChange}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="ms-form-grid-3" style={{ marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-email" className="form-label">Personal Email Address *</label>
                  <input id="st-email" name="personalEmail" type="email" className="form-input" required value={formData.personalEmail} onChange={handleChange} placeholder="name@example.com" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-phone" className="form-label">Primary Phone *</label>
                  <input id="st-phone" name="phoneNumber" type="tel" className="form-input" required value={formData.phoneNumber} onChange={handleChange} placeholder="+91 9876543210" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-alt" className="form-label">Alternate Phone</label>
                  <input id="st-alt" name="alternatePhoneNumber" type="tel" className="form-input" value={formData.alternatePhoneNumber} onChange={handleChange} />
                </div>
              </div>

              <div className="ms-form-grid-3">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-addr" className="form-label">Residential Address</label>
                  <input id="st-addr" name="residentialAddress" type="text" className="form-input" value={formData.residentialAddress} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-ecn" className="form-label">Emergency Contact Name</label>
                  <input id="st-ecn" name="emergencyContactName" type="text" className="form-input" value={formData.emergencyContactName} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-ecp" className="form-label">Emergency Contact Phone</label>
                  <input id="st-ecp" name="emergencyContactPhone" type="tel" className="form-input" value={formData.emergencyContactPhone} onChange={handleChange} />
                </div>
              </div>
            </Card>

            {/* Section 2: Role & Clinical Credentials */}
            <Card title="2. Role Assignment & Hospital Credentials" subtitle="Assign authorized MediSphere clinical or operational role.">
              <div className="ms-form-grid-3" style={{ marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-role" className="form-label">Hospital Role *</label>
                  <select id="st-role" name="role" className="form-select" value={formData.role} onChange={handleChange}>
                    <option value="DOCTOR">Doctor / Physician</option>
                    <option value="LABORATORY_STAFF">Laboratory Staff</option>
                    <option value="RECEPTIONIST">Receptionist</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-id" className="form-label">Employee / Staff ID *</label>
                  <input id="st-id" name="staffId" type="text" className="form-input" required value={formData.staffId} onChange={handleChange} style={{ fontFamily: 'monospace' }} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-dept" className="form-label">Department *</label>
                  <select id="st-dept" name="department" className="form-select" value={formData.department} onChange={handleChange}>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="ms-form-grid-3" style={{ marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-spec" className="form-label">Specialization / Job Title *</label>
                  <input id="st-spec" name="specialization" type="text" className="form-input" required value={formData.specialization} onChange={handleChange} placeholder="e.g. Interventional Cardiology" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-qual" className="form-label">Qualifications</label>
                  <input id="st-qual" name="qualifications" type="text" className="form-input" value={formData.qualifications} onChange={handleChange} placeholder="e.g. MBBS, MD" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-exp" className="form-label">Experience (Years)</label>
                  <input id="st-exp" name="yearsOfExperience" type="number" min="0" max="70" className="form-input" value={formData.yearsOfExperience} onChange={handleChange} />
                </div>
              </div>

              <div className="ms-form-grid-3">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-lic" className="form-label">Medical / Lab License #</label>
                  <input id="st-lic" name="licenseNumber" type="text" className="form-input" value={formData.licenseNumber} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-join" className="form-label">Joining Date *</label>
                  <input id="st-join" name="joiningDate" type="date" className="form-input" required value={formData.joiningDate} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="st-emp" className="form-label">Employment Type</label>
                  <select id="st-emp" name="employmentType" className="form-select" value={formData.employmentType} onChange={handleChange}>
                    <option value="Full-Time">Full-Time</option>
                    <option value="Part-Time">Part-Time</option>
                    <option value="Visiting Consultant">Visiting Consultant</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>
              </div>
            </Card>

            {/* Section 3: Role-specific operational config */}
            <Card title="3. Role-Specific Workspace Settings">
              {formData.role === 'DOCTOR' && (
                <div>
                  <div className="ms-form-grid-3" style={{ marginBottom: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="st-fee" className="form-label">Consultation Fee (INR)</label>
                      <input id="st-fee" name="consultationFee" type="number" min="0" className="form-input" value={formData.consultationFee} onChange={handleChange} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="st-start" className="form-label">OPD Start Time</label>
                      <input id="st-start" name="opdStartTime" type="time" className="form-input" value={formData.opdStartTime} onChange={handleChange} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="st-end" className="form-label">OPD End Time</label>
                      <input id="st-end" name="opdEndTime" type="time" className="form-input" value={formData.opdEndTime} onChange={handleChange} />
                    </div>
                  </div>
                  <div className="ms-form-grid-2">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="st-room" className="form-label">Assigned Consultation Room</label>
                      <input id="st-room" name="roomNumber" type="text" className="form-input" value={formData.roomNumber} onChange={handleChange} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <span className="form-label">Available Consultation Days</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        {WEEKDAYS.map((day) => {
                          const active = formData.availableDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => handleDayToggle(day)}
                              style={{
                                padding: '0.3rem 0.65rem',
                                borderRadius: 'var(--radius-sm)',
                                border: active ? '1px solid var(--primary-600)' : '1px solid var(--border-color)',
                                backgroundColor: active ? 'var(--primary-600)' : '#FFFFFF',
                                color: active ? '#FFFFFF' : 'var(--text-secondary)',
                                fontSize: '0.78rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              {day.slice(0, 3)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {formData.role === 'LABORATORY_STAFF' && (
                <div className="ms-form-grid-3">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="st-labsec" className="form-label">Primary Lab Section</label>
                    <input id="st-labsec" name="labSection" type="text" className="form-input" value={formData.labSection} onChange={handleChange} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="st-labcert" className="form-label">Technical Certifications</label>
                    <input id="st-labcert" name="technicalCertifications" type="text" className="form-input" value={formData.technicalCertifications} onChange={handleChange} placeholder="e.g. NABL, MLT" />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="st-labshift" className="form-label">Shift Preference</label>
                    <input id="st-labshift" name="labShiftPreference" type="text" className="form-input" value={formData.labShiftPreference} onChange={handleChange} />
                  </div>
                </div>
              )}

              {formData.role === 'RECEPTIONIST' && (
                <div className="ms-form-grid-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="st-desk" className="form-label">Assigned Desk</label>
                    <input id="st-desk" name="receptionDesk" type="text" className="form-input" value={formData.receptionDesk} onChange={handleChange} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="st-rshift" className="form-label">Shift Timing</label>
                    <input id="st-rshift" name="receptionShiftTiming" type="text" className="form-input" value={formData.receptionShiftTiming} onChange={handleChange} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="st-lang" className="form-label">Languages Spoken</label>
                    <input id="st-lang" name="languagesSpoken" type="text" className="form-input" value={formData.languagesSpoken} onChange={handleChange} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="st-duties" className="form-label">Primary Responsibilities</label>
                    <input id="st-duties" name="primaryResponsibilities" type="text" className="form-input" value={formData.primaryResponsibilities} onChange={handleChange} />
                  </div>
                </div>
              )}
            </Card>

            {/* Section 4: Official System Login Preview */}
            <Card title="4. Official MediSphere Login Identity" subtitle="Staff members authenticate using this system login email.">
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  type="text"
                  className="form-input"
                  value={officialLoginId}
                  onChange={(e) => setOfficialLoginId(e.target.value)}
                  style={{ flex: '1 1 280px', fontFamily: 'monospace', fontWeight: 600 }}
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleRegenerateLoginId} loading={isCheckingLoginId}>
                  Verify / Regenerate Unique ID
                </Button>
              </div>
            </Card>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to="/receptionist/staff">
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  Cancel
                </Button>
              </Link>
              <Button type="submit" variant="primary" loading={isSubmitting}>
                Provision Staff Account & Send Invite
              </Button>
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
};

export default AddNewStaffPage;
