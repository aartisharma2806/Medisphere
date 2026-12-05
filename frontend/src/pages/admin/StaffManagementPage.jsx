import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { staffService } from '../../services/staffService';
import { USER_ROLES } from '../../utils/constants';

const DEPARTMENTS = [
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'Orthopedics',
  'General Medicine',
  'Emergency & Trauma',
  'Pathology & Laboratory',
  'Radiology & Imaging',
  'Front Desk & Reception',
  'Pharmacy Services',
  'Administration & Records',
];

export const StaffManagementPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [viewingStaff, setViewingStaff] = useState(null);

  // Add Form State
  const [formFullName, setFormFullName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formStaffId, setFormStaffId] = useState('DOC-1001');
  const [formDepartment, setFormDepartment] = useState('General Medicine');
  const [formRole, setFormRole] = useState('DOCTOR');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Edit Form State
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editRole, setEditRole] = useState('DOCTOR');
  const [editNotes, setEditNotes] = useState('');
  const [editError, setEditError] = useState('');

  // Synchronize URL tab parameter (?tab=add or ?tab=invitations)
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'add') {
      handleOpenAddModal();
    } else if (tab === 'invitations') {
      setStatusFilter('INVITED');
    }
  }, [searchParams]);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (searchTerm) params.search = searchTerm;
      if (roleFilter) params.role = roleFilter;
      if (statusFilter === 'ACTIVE') params.isActive = true;
      if (statusFilter === 'INACTIVE') params.isActive = false;
      if (statusFilter === 'INVITED') params.status = 'INVITED';

      const res = await staffService.getStaffList(params);
      if (res && res.data) {
        setStaffList(res.data);
      }
    } catch (err) {
      console.error('[MediSphere] Failed to load staff list:', err);
      setError(err.response?.data?.message || 'Failed to retrieve hospital staff members from server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchStaff();
  };

  // Auto-suggest staff ID prefix when role changes
  const handleRoleChange = (newRole) => {
    setFormRole(newRole);
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    if (newRole === 'DOCTOR') {
      setFormStaffId(`DOC-${randomNum}`);
      setFormDepartment('General Medicine');
    } else if (newRole === 'RECEPTIONIST') {
      setFormStaffId(`REC-${randomNum}`);
      setFormDepartment('Front Desk & Reception');
    } else if (newRole === 'LABORATORY_STAFF') {
      setFormStaffId(`LAB-${randomNum}`);
      setFormDepartment('Pathology & Laboratory');
    }
  };

  const handleOpenAddModal = () => {
    handleRoleChange('DOCTOR');
    setFormFullName('');
    setFormEmail('');
    setFormPhone('');
    setFormNotes('');
    setFormError('');
    setIsAddModalOpen(true);
  };

  const handleAddStaffSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formFullName.trim()) {
      setFormError('Please enter the staff member\'s full name.');
      return;
    }
    if (!formEmail.trim() || !formEmail.includes('@')) {
      setFormError('Please enter a valid personal email address.');
      return;
    }
    if (!formStaffId.trim()) {
      setFormError('Staff ID is required (e.g., DOC-1001, REC-1001, LAB-1001).');
      return;
    }

    try {
      setActionLoading(true);
      const payload = {
        fullName: formFullName.trim(),
        email: formEmail.trim(),
        phoneNumber: formPhone.trim() || null,
        staffId: formStaffId.trim(),
        department: formDepartment,
        role: formRole,
        notes: formNotes.trim() || null,
      };

      await staffService.provisionStaff(payload);
      setSuccess(`Staff member ${formFullName} (${formStaffId}) was successfully provisioned! Onboarding invitation has been dispatched.`);
      setIsAddModalOpen(false);
      // Clear tab param if open
      if (searchParams.get('tab') === 'add') {
        searchParams.delete('tab');
        setSearchParams(searchParams);
      }
      fetchStaff();
    } catch (err) {
      console.error('[MediSphere] Provisioning failed:', err);
      const backendMsg = err.response?.data?.message || err.response?.data?.error || err.message;
      setFormError(backendMsg || 'Failed to provision staff member. Please check details.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenEditModal = (staff) => {
    setEditingStaff(staff);
    setEditFullName(staff.fullName || '');
    setEditPhone(staff.phoneNumber || '');
    setEditDepartment(staff.department || DEPARTMENTS[0]);
    setEditRole(staff.role || 'DOCTOR');
    setEditNotes(staff.notes || '');
    setEditError('');
  };

  const handleEditStaffSubmit = async (e) => {
    e.preventDefault();
    if (!editingStaff) return;
    setEditError('');

    if (!editFullName.trim()) {
      setEditError('Full name is required.');
      return;
    }
    if (!editDepartment.trim()) {
      setEditError('Department is required.');
      return;
    }

    try {
      setActionLoading(true);
      const payload = {
        fullName: editFullName.trim(),
        phoneNumber: editPhone.trim() || null,
        department: editDepartment.trim(),
        role: editRole,
        notes: editNotes.trim() || null,
      };

      await staffService.updateStaff(editingStaff.id, payload);
      setSuccess(`Staff details for ${editFullName} (${editingStaff.staffId}) updated successfully.`);
      setEditingStaff(null);
      fetchStaff();
    } catch (err) {
      console.error('[MediSphere] Edit staff failed:', err);
      const backendMsg = err.response?.data?.message || err.response?.data?.error || err.message;
      setEditError(backendMsg || 'Failed to update staff details. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusToggle = async (staff) => {
    const actionLabel = staff.isActive ? 'deactivate' : 'reactivate';
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${staff.fullName} (${staff.staffId})?`)) {
      return;
    }

    try {
      setActionLoading(true);
      setError('');
      setSuccess('');
      await staffService.updateStaffStatus(staff.id, !staff.isActive);
      setSuccess(`Staff account for ${staff.fullName} was successfully ${staff.isActive ? 'deactivated' : 'reactivated'}.`);
      fetchStaff();
    } catch (err) {
      console.error('[MediSphere] Status update failed:', err);
      setError(err.response?.data?.message || 'Could not update staff activation status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResendInvite = async (staff) => {
    try {
      setActionLoading(true);
      setError('');
      setSuccess('');
      await staffService.resendInvitation(staff.id);
      setSuccess(`Onboarding invitation email re-sent successfully to ${staff.email}.`);
      fetchStaff();
    } catch (err) {
      console.error('[MediSphere] Resend invite failed:', err);
      setError(err.response?.data?.message || 'Failed to resend invitation email.');
    } finally {
      setActionLoading(false);
    }
  };

  // Staff summary stats
  const stats = useMemo(() => {
    const total = staffList.length;
    const doctors = staffList.filter((s) => s.role === 'DOCTOR').length;
    const receptionists = staffList.filter((s) => s.role === 'RECEPTIONIST').length;
    const laboratory = staffList.filter((s) => s.role === 'LABORATORY_STAFF' || s.role === 'LAB_STAFF').length;
    const pending = staffList.filter((s) => s.invitationStatus === 'INVITED' || s.invitationStatus === 'PENDING_SETUP').length;
    return { total, doctors, receptionists, laboratory, pending };
  }, [staffList]);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'DOCTOR':
        return <span className="badge badge-doctor">Doctor</span>;
      case 'RECEPTIONIST':
        return <span className="badge badge-receptionist">Receptionist</span>;
      case 'LABORATORY_STAFF':
      case 'LAB_STAFF':
        return <span className="badge badge-laboratory">Lab Staff</span>;
      default:
        return <span className="badge">{role}</span>;
    }
  };

  const getAccountStatusPill = (isActive) => {
    return isActive ? (
      <span className="status-pill status-pill-active">Active</span>
    ) : (
      <span className="status-pill status-pill-inactive">Deactivated</span>
    );
  };

  const getInvitationStatusPill = (invitationStatus) => {
    switch (invitationStatus) {
      case 'ACTIVE':
        return <span className="status-pill status-pill-active">Activated</span>;
      case 'INVITED':
        return <span className="status-pill status-pill-invited">Invited</span>;
      case 'PENDING_SETUP':
      default:
        return <span className="status-pill status-pill-pending">Pending Setup</span>;
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800 }}>Hospital Staff Management</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Provision healthcare practitioners, manage assigned roles, and track invitation status.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Button
            variant="primary"
            onClick={handleOpenAddModal}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Staff Member
          </Button>
        </div>
      </div>

      {/* Global Alerts */}
      {success && (
        <div className="alert alert-success" role="status" style={{ marginBottom: '1.25rem' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <div style={{ flex: 1 }}>{success}</div>
          <button
            onClick={() => setSuccess('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: '1rem' }}
          >
            ✕
          </button>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div style={{ flex: 1 }}>{error}</div>
          <button
            onClick={() => setError('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: '1rem' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="dashboard-grid" style={{ marginBottom: '1.5rem', marginTop: 0 }}>
        <Card className="stat-card">
          <span className="stat-label">Total Staff</span>
          <span className="stat-value">{stats.total}</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Registered personnel</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Physicians / Doctors</span>
          <span className="stat-value">{stats.doctors}</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--primary-600)' }}>Clinical staff</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Receptionists</span>
          <span className="stat-value">{stats.receptionists}</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--info)' }}>Front desk operations</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Pending / Invited</span>
          <span className="stat-value">{stats.pending}</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--warning)' }}>Awaiting password activation</span>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <div className="filter-bar">
        <form onSubmit={handleSearchSubmit} className="filter-group" style={{ flex: 1, minWidth: '260px' }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: '360px' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search name, email, staff ID, department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
            />
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--text-muted)"
              strokeWidth="2"
              style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <Button type="submit" variant="secondary">Search</Button>
          {searchTerm && (
            <Button
              type="button"
              variant="outline"
              onClick={() => { setSearchTerm(''); fetchStaff(); }}
            >
              Clear
            </Button>
          )}
        </form>

        <div className="filter-group">
          {/* Role Filter */}
          <select
            className="form-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{ width: 'auto', minWidth: '150px' }}
          >
            <option value="">All Staff Roles</option>
            <option value="DOCTOR">Doctors</option>
            <option value="RECEPTIONIST">Receptionists</option>
            <option value="LABORATORY_STAFF">Laboratory Staff</option>
          </select>

          {/* Status Filter */}
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 'auto', minWidth: '160px' }}
          >
            <option value="">All Account Statuses</option>
            <option value="ACTIVE">Active Accounts</option>
            <option value="INACTIVE">Deactivated Accounts</option>
            <option value="INVITED">Pending Invitations</option>
          </select>
        </div>
      </div>

      {/* Staff Table Required by Prompt:
          Staff ID | Name | Email | Role | Department | Account Status | Invitation Status | Actions
      */}
      {loading ? (
        <LoadingSpinner message="Loading hospital staff registry..." />
      ) : staffList.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>🩺</div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>No Staff Members Found</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
            {searchTerm || roleFilter || statusFilter
              ? 'No staff members matched your current filter criteria. Try adjusting or clearing your search.'
              : 'No staff members have been provisioned yet. Click "Add Staff Member" to onboard physicians, receptionists, or lab staff.'}
          </p>
          <Button variant="primary" onClick={handleOpenAddModal}>Add First Staff Member</Button>
        </Card>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Staff ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
                <th>Account Status</th>
                <th>Invitation Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {staffList.map((staff) => (
                <tr key={staff.id} style={{ opacity: staff.isActive ? 1 : 0.65 }}>
                  {/* Staff ID */}
                  <td>
                    <code style={{ fontSize: '0.85rem', fontWeight: 600, backgroundColor: 'var(--bg-subtle)', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>
                      {staff.staffId}
                    </code>
                    {staff.staffLoginId && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--primary-600)', marginTop: '0.2rem', fontFamily: 'monospace' }}>
                        {staff.staffLoginId}
                      </div>
                    )}
                  </td>

                  {/* Name */}
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: staff.role === 'DOCTOR' ? '#e0e7ff' : staff.role === 'RECEPTIONIST' ? '#f3e8ff' : '#fef3c7',
                        color: staff.role === 'DOCTOR' ? '#3730a3' : staff.role === 'RECEPTIONIST' ? '#6b21a8' : '#92400e',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {staff.firstName ? staff.firstName[0] : 'S'}{staff.lastName ? staff.lastName[0] : ''}
                      </div>
                      <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                        {staff.fullName || 'Staff Member'}
                      </span>
                    </div>
                  </td>

                  {/* Email */}
                  <td>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {staff.email}
                    </span>
                  </td>

                  {/* Role */}
                  <td>{getRoleBadge(staff.role)}</td>

                  {/* Department */}
                  <td>
                    <span style={{ fontSize: '0.85rem' }}>{staff.department}</span>
                  </td>

                  {/* Account Status */}
                  <td>{getAccountStatusPill(staff.isActive)}</td>

                  {/* Invitation Status */}
                  <td>{getInvitationStatusPill(staff.invitationStatus)}</td>

                  {/* Actions */}
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {/* Resend Invitation (if not already activated) */}
                      {staff.invitationStatus !== 'ACTIVE' && (
                        <button
                          className="btn btn-outline"
                          onClick={() => handleResendInvite(staff)}
                          disabled={actionLoading}
                          title="Resend invitation email"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem' }}
                        >
                          Resend Invite
                        </button>
                      )}

                      {/* Edit Details */}
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleOpenEditModal(staff)}
                        disabled={actionLoading}
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem' }}
                      >
                        Edit
                      </button>

                      {/* View Details */}
                      <button
                        className="btn btn-outline"
                        onClick={() => setViewingStaff(staff)}
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem' }}
                      >
                        Details
                      </button>

                      {/* Deactivate / Reactivate Toggle */}
                      <button
                        className={staff.isActive ? 'btn btn-outline' : 'btn btn-primary'}
                        onClick={() => handleStatusToggle(staff)}
                        disabled={actionLoading}
                        style={{
                          padding: '0.35rem 0.6rem',
                          fontSize: '0.75rem',
                          color: staff.isActive ? '#b91c1c' : undefined,
                          borderColor: staff.isActive ? '#fca5a5' : undefined,
                        }}
                      >
                        {staff.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Staff Member Modal */}
      {isAddModalOpen && (
        <div className="modal-backdrop" onClick={() => !actionLoading && setIsAddModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Provision New Staff Member</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '0.15rem' }}>
                  Invites practitioner to MediSphere via secure Supabase Auth invitation.
                </p>
              </div>
              <button
                onClick={() => !actionLoading && setIsAddModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddStaffSubmit}>
              <div className="modal-body">
                {formError && (
                  <div className="alert alert-error">
                    <div>{formError}</div>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="staff-role">Assigned Hospital Role *</label>
                  <select
                    id="staff-role"
                    className="form-select"
                    value={formRole}
                    onChange={(e) => handleRoleChange(e.target.value)}
                    disabled={actionLoading}
                    required
                  >
                    <option value="DOCTOR">Doctor / Physician (Clinical Privileges)</option>
                    <option value="RECEPTIONIST">Receptionist (Front Desk & Scheduling)</option>
                    <option value="LABORATORY_STAFF">Laboratory Staff (Sample Testing)</option>
                  </select>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Admin roles cannot be provisioned via staff onboarding.
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="staff-name">Full Name *</label>
                  <input
                    id="staff-name"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Dr. Arthur Conan Doyle"
                    value={formFullName}
                    onChange={(e) => setFormFullName(e.target.value)}
                    required
                    disabled={actionLoading}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="staff-email">Personal Email Address *</label>
                  <input
                    id="staff-email"
                    type="email"
                    className="form-input"
                    placeholder="doctor@hospital.org"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    required
                    disabled={actionLoading}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    An activation link will be dispatched to this email so the employee can set their own password securely.
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="staff-id">Staff ID *</label>
                    <input
                      id="staff-id"
                      type="text"
                      className="form-input"
                      value={formStaffId}
                      onChange={(e) => setFormStaffId(e.target.value.toUpperCase())}
                      required
                      disabled={actionLoading}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="staff-phone">Phone Number</label>
                    <input
                      id="staff-phone"
                      type="tel"
                      className="form-input"
                      placeholder="+1 (555) 012-3456"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="staff-department">Department *</label>
                  <select
                    id="staff-department"
                    className="form-select"
                    value={formDepartment}
                    onChange={(e) => setFormDepartment(e.target.value)}
                    disabled={actionLoading}
                    required
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="staff-notes">Internal Notes (Optional)</label>
                  <textarea
                    id="staff-notes"
                    className="form-textarea"
                    rows="2"
                    placeholder="Specialty certifications, duty shifts, or hospital floor assignment..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    disabled={actionLoading}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={actionLoading}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={actionLoading}>
                  {actionLoading ? (
                    <>
                      <span className="btn-spinner" />
                      <span>Provisioning Staff...</span>
                    </>
                  ) : (
                    'Provision & Send Invitation'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Staff Member Modal */}
      {editingStaff && (
        <div className="modal-backdrop" onClick={() => !actionLoading && setEditingStaff(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Edit Staff Member Details</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '0.15rem' }}>
                  Update practitioner credentials, role assignment, and hospital department.
                </p>
              </div>
              <button
                onClick={() => !actionLoading && setEditingStaff(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditStaffSubmit}>
              <div className="modal-body">
                {editError && (
                  <div className="alert alert-error">
                    <div>{editError}</div>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Staff ID (Read Only)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editingStaff.staffId}
                    disabled
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address (Read Only)</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editingStaff.email}
                    disabled
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-role">Assigned Hospital Role *</label>
                  <select
                    id="edit-role"
                    className="form-select"
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    disabled={actionLoading}
                    required
                  >
                    <option value="DOCTOR">Doctor / Physician (Clinical Privileges)</option>
                    <option value="RECEPTIONIST">Receptionist (Front Desk & Scheduling)</option>
                    <option value="LABORATORY_STAFF">Laboratory Staff (Sample Testing)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-fullname">Full Name *</label>
                  <input
                    id="edit-fullname"
                    type="text"
                    className="form-input"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    required
                    disabled={actionLoading}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-dept">Department *</label>
                    <select
                      id="edit-dept"
                      className="form-select"
                      value={editDepartment}
                      onChange={(e) => setEditDepartment(e.target.value)}
                      disabled={actionLoading}
                      required
                    >
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-phone">Phone Number</label>
                    <input
                      id="edit-phone"
                      type="tel"
                      className="form-input"
                      placeholder="+1 (555) 012-3456"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      disabled={actionLoading}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-notes">Internal Notes (Optional)</label>
                  <textarea
                    id="edit-notes"
                    className="form-textarea"
                    rows="2"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    disabled={actionLoading}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setEditingStaff(null)}
                  disabled={actionLoading}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={actionLoading}>
                  {actionLoading ? (
                    <>
                      <span className="btn-spinner" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Staff Details Modal */}
      {viewingStaff && (
        <div className="modal-backdrop" onClick={() => setViewingStaff(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Staff Member Details</h2>
              <button
                onClick={() => setViewingStaff(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '50%',
                  backgroundColor: '#e0e7ff',
                  color: '#3730a3',
                  fontWeight: 800,
                  fontSize: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {viewingStaff.firstName ? viewingStaff.firstName[0] : 'S'}{viewingStaff.lastName ? viewingStaff.lastName[0] : ''}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>{viewingStaff.fullName}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0.2rem 0 0' }}>{viewingStaff.email}</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.9rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', display: 'block' }}>Staff Identifier</span>
                  <strong>{viewingStaff.staffId}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', display: 'block' }}>Staff Login ID</span>
                  <code style={{ fontSize: '0.85rem', color: 'var(--primary-600)', fontWeight: 700 }}>
                    {viewingStaff.staffLoginId || 'Not assigned'}
                  </code>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', display: 'block' }}>Assigned Role</span>
                  {getRoleBadge(viewingStaff.role)}
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', display: 'block' }}>Department</span>
                  <span>{viewingStaff.department}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', display: 'block' }}>Account Status</span>
                  {getAccountStatusPill(viewingStaff.isActive)}
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', display: 'block' }}>Invitation Status</span>
                  {getInvitationStatusPill(viewingStaff.invitationStatus)}
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', display: 'block' }}>Contact Phone</span>
                  <span>{viewingStaff.phoneNumber || 'Not provided'}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', display: 'block' }}>Invited Date</span>
                  <span>{viewingStaff.invitedAt ? new Date(viewingStaff.invitedAt).toLocaleDateString() : 'N/A'}</span>
                </div>
              </div>

              {viewingStaff.notes && (
                <div style={{ backgroundColor: 'var(--bg-subtle)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                  <span style={{ fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Internal Staff Notes:</span>
                  <p style={{ color: 'var(--text-secondary)', margin: 0 }}>{viewingStaff.notes}</p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <Button
                variant="primary"
                onClick={() => {
                  const staffToEdit = viewingStaff;
                  setViewingStaff(null);
                  handleOpenEditModal(staffToEdit);
                }}
              >
                Edit Details
              </Button>
              <Button variant="secondary" onClick={() => setViewingStaff(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffManagementPage;
