import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { UsersIcon, ActivityIcon, FlaskIcon, PlusIcon, SearchIcon } from '../../components/common/Icons';
import { formatDate, formatDateTime } from '../../utils/formatters';

const DIRECTORY_TABS = [
  { id: 'ALL', label: 'All Staff', path: '/receptionist/staff' },
  { id: 'DOCTORS', label: 'Doctors', path: '/receptionist/staff/doctors' },
  { id: 'LABORATORY', label: 'Laboratory Staff', path: '/receptionist/staff/laboratory' },
  { id: 'RECEPTIONISTS', label: 'Receptionists', path: '/receptionist/staff/receptionists' },
  { id: 'STATUS', label: 'Account Status', path: '/receptionist/staff/status' },
  { id: 'INVITATIONS', label: 'Invitations', path: '/receptionist/staff/invitations' },
  { id: 'AUDIT_LOGS', label: 'Audit Logs', path: '/receptionist/staff/audit-logs' },
];

export const StaffDirectoryPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const getTabFromPath = () => {
    const path = location.pathname;
    if (path.includes('/doctors')) return 'DOCTORS';
    if (path.includes('/laboratory')) return 'LABORATORY';
    if (path.includes('/receptionists')) return 'RECEPTIONISTS';
    if (path.includes('/status')) return 'STATUS';
    if (path.includes('/invitations')) return 'INVITATIONS';
    if (path.includes('/audit-logs')) return 'AUDIT_LOGS';
    return 'ALL';
  };

  const [activeTab, setActiveTab] = useState(getTabFromPath);
  const [staffList, setStaffList] = useState([]);
  const [invitationsList, setInvitationsList] = useState([]);
  const [auditLogsList, setAuditLogsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [toast, setToast] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('ALL');

  const [selectedStaffDetail, setSelectedStaffDetail] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [statusConfirmStaff, setStatusConfirmStaff] = useState(null);

  useEffect(() => {
    setActiveTab(getTabFromPath());
  }, [location.pathname]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [staffData, invitesData, auditData] = await Promise.all([
        receptionistService.getStaffList(),
        receptionistService.getStaffInvitations().catch(() => []),
        receptionistService.getStaffAuditLogs().catch(() => []),
      ]);
      setStaffList(Array.isArray(staffData) ? staffData : []);
      setInvitationsList(Array.isArray(invitesData) ? invitesData : []);
      setAuditLogsList(Array.isArray(auditData) ? auditData : []);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message || 'Unable to load staff records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalStaff = staffList.length;
  const activeDoctors = staffList.filter((s) => s.role === 'DOCTOR' && s.isActive).length;
  const activeLab = staffList.filter(
    (s) => (s.role === 'LABORATORY' || s.role === 'LABORATORY_STAFF') && s.isActive
  ).length;
  const activeRec = staffList.filter((s) => s.role === 'RECEPTIONIST' && s.isActive).length;

  const baseSource = activeTab === 'INVITATIONS' && invitationsList.length > 0 ? invitationsList : staffList;

  const filteredStaff = baseSource.filter((s) => {
    if (activeTab === 'DOCTORS' && s.role !== 'DOCTOR') return false;
    if (activeTab === 'LABORATORY' && s.role !== 'LABORATORY' && s.role !== 'LABORATORY_STAFF') return false;
    if (activeTab === 'RECEPTIONISTS' && s.role !== 'RECEPTIONIST') return false;
    if (activeTab === 'INVITATIONS' && invitationsList.length === 0) {
      if (!s.invitationStatus || s.invitationStatus === 'ACCEPTED') return false;
    }

    if (selectedDepartment !== 'ALL' && s.department !== selectedDepartment) return false;

    if (selectedStatusFilter !== 'ALL') {
      if (selectedStatusFilter === 'ACTIVE' && !s.isActive) return false;
      if (selectedStatusFilter === 'DEACTIVATED' && s.isActive) return false;
      if (selectedStatusFilter === 'PENDING' && s.invitationStatus === 'ACCEPTED') return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = (s.fullName || '').toLowerCase().includes(q);
      const matchId = (s.staffId || '').toLowerCase().includes(q);
      const matchLogin = (s.staffLoginId || s.email || '').toLowerCase().includes(q);
      const matchEmail = (s.personalEmail || '').toLowerCase().includes(q);
      const matchDept = (s.department || '').toLowerCase().includes(q);
      const matchSpec = (s.specialization || '').toLowerCase().includes(q);
      return matchName || matchId || matchLogin || matchEmail || matchDept || matchSpec;
    }

    return true;
  });

  const allDepartments = Array.from(new Set(staffList.map((s) => s.department).filter(Boolean)));

  const handleTabChange = (tabId, path) => {
    setActiveTab(tabId);
    navigate(path);
  };

  const handleResendInvite = async (staffId, staffName) => {
    setActionLoading(true);
    setToast(null);
    try {
      const result = await receptionistService.resendStaffInvitation(staffId);
      setToast({
        type: 'success',
        title: 'Invitation Dispatched',
        message: result?.invitationDeliveryNote || `Invitation email sent to ${staffName}.`,
      });
      fetchData();
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Invitation Failed',
        message: err.response?.data?.message || err.message || 'Unable to resend invitation.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!statusConfirmStaff) return;
    setActionLoading(true);
    setToast(null);
    try {
      const newStatus = !statusConfirmStaff.isActive;
      await receptionistService.updateStaffStatus(statusConfirmStaff.id, newStatus);
      setToast({
        type: 'success',
        title: `Account ${newStatus ? 'Activated' : 'Deactivated'}`,
        message: `${statusConfirmStaff.fullName} (${statusConfirmStaff.staffId}) is now ${newStatus ? 'active' : 'deactivated'}.`,
      });
      setStatusConfirmStaff(null);
      fetchData();
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Status Update Failed',
        message: err.response?.data?.message || err.message || 'Unable to update staff status.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewDetails = (staff) => {
    setSelectedStaffDetail(staff);
    setIsEditing(false);
    setEditFormData({
      phoneNumber: staff.phoneNumber || '',
      department: staff.department || '',
      specialization: staff.specialization || '',
      notes: staff.notes || '',
    });
  };

  const handleSaveEdit = async () => {
    if (!selectedStaffDetail) return;
    setActionLoading(true);
    try {
      await receptionistService.updateStaff(selectedStaffDetail.id, editFormData);
      setToast({
        type: 'success',
        title: 'Staff Profile Updated',
        message: `Updated details for ${selectedStaffDetail.fullName}.`,
      });
      setSelectedStaffDetail(null);
      setIsEditing(false);
      fetchData();
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Update Failed',
        message: err.response?.data?.message || err.message || 'Unable to save staff profile changes.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const copyToClipboard = (value) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setToast({
      type: 'info',
      title: 'Copied to Clipboard',
      message: `Copied ${value}`,
    });
  };

  return (
    <div>
      <PageHeader
        title="Staff Directory & Administration"
        subtitle="Manage hospital practitioners, lab specialists, reception accounts, invitations, and audit logs."
        actions={
          <Link to="/receptionist/staff/add">
            <Button variant="primary" size="sm">
              <PlusIcon size={15} />
              Add Staff Member
            </Button>
          </Link>
        }
      />

      {toast && (
        <div style={{ marginBottom: '1.25rem' }}>
          <ToastBanner
            type={toast.type}
            title={toast.title}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      {/* KPI Metrics */}
      <div className="ms-kpi-grid">
        <StatCard title="Total Staff" value={totalStaff} subtitle="Provisioned accounts" icon={<UsersIcon size={20} />} tone="navy" />
        <StatCard title="Active Doctors" value={activeDoctors} subtitle="Consulting physicians" icon={<ActivityIcon size={20} />} tone="teal" />
        <StatCard title="Active Lab Staff" value={activeLab} subtitle="Diagnostic technicians" icon={<FlaskIcon size={20} />} tone="info" />
        <StatCard title="Active Receptionists" value={activeRec} subtitle="Front desk operators" icon={<UsersIcon size={20} />} tone="success" />
      </div>

      {/* Category Route Tabs */}
      <div className="ms-tabs">
        {DIRECTORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`ms-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => handleTabChange(tab.id, tab.path)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Filter Toolbar */}
      {activeTab !== 'AUDIT_LOGS' && (
        <Card style={{ marginBottom: '1.25rem' }}>
          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <div className="filter-group" style={{ flex: '1 1 260px' }}>
              <label htmlFor="staff-search" className="form-label" style={{ marginBottom: '0.35rem' }}>Search Personnel</label>
              <div style={{ position: 'relative' }}>
                <SearchIcon
                  size={15}
                  style={{
                    position: 'absolute',
                    left: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                    pointerEvents: 'none',
                  }}
                />
                <input
                  id="staff-search"
                  type="text"
                  className="form-input"
                  placeholder="Search by name, Staff ID, login ID, department..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ paddingLeft: '2.25rem' }}
                />
              </div>
            </div>

            <div className="filter-group" style={{ minWidth: '175px' }}>
              <label htmlFor="staff-dept" className="form-label" style={{ marginBottom: '0.35rem' }}>Department</label>
              <select
                id="staff-dept"
                className="form-select"
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
              >
                <option value="ALL">All Departments</option>
                {allDepartments.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div className="filter-group" style={{ minWidth: '175px' }}>
              <label htmlFor="staff-status" className="form-label" style={{ marginBottom: '0.35rem' }}>Account Status</label>
              <select
                id="staff-status"
                className="form-select"
                value={selectedStatusFilter}
                onChange={(e) => setSelectedStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active Accounts</option>
                <option value="DEACTIVATED">Deactivated</option>
                <option value="PENDING">Pending Setup</option>
              </select>
            </div>
          </div>
        </Card>
      )}

      {/* Main Content Card */}
      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={6} cols={6} />
          </div>
        ) : errorMessage ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={errorMessage} onRetry={fetchData} />
          </div>
        ) : activeTab === 'AUDIT_LOGS' ? (
          auditLogsList.length === 0 ? (
            <EmptyState
              title="No audit logs recorded yet"
              description="Provisioning, status updates, and invitation dispatches appear here chronologically."
            />
          ) : (
            <div className="table-responsive">
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Staff ID</th>
                    <th>Staff Name</th>
                    <th>Performed By</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogsList.map((log) => (
                    <tr key={log.id}>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td>
                        <StatusBadge
                          status={log.action?.includes('CREATED') ? 'COMPLETED' : 'INFO'}
                          label={log.action}
                        />
                      </td>
                      <td><code>{log.targetStaffId}</code></td>
                      <td style={{ fontWeight: 600 }}>{log.targetStaffName}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{log.performedBy}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredStaff.length === 0 ? (
          <EmptyState
            icon={<UsersIcon size={26} />}
            title="No staff records match filters"
            description="Provision new hospital staff or relax your department and status filters."
            action={
              <Link to="/receptionist/staff/add">
                <Button variant="primary" size="sm">Provision Staff Member</Button>
              </Link>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Staff ID</th>
                  <th>Name & Role</th>
                  <th>Official Login ID</th>
                  <th>Personal Email & Phone</th>
                  <th>Department & Specialty</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.map((staff) => {
                  const isDoctor = staff.role === 'DOCTOR';
                  return (
                    <tr key={staff.id}>
                      <td>
                        <code style={{ fontWeight: 700, fontSize: '0.78rem', backgroundColor: 'var(--bg-subtle)', padding: '0.2rem 0.45rem', borderRadius: 'var(--radius-sm)' }}>
                          {staff.staffId || 'N/A'}
                        </code>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                          {isDoctor ? `Dr. ${staff.fullName}` : staff.fullName}
                        </div>
                        <div style={{ marginTop: '0.2rem' }}>
                          <StatusBadge status={staff.role} />
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span style={{ fontFamily: 'monospace', fontSize: '0.78rem', fontWeight: 600, color: 'var(--primary-800)' }}>
                            {staff.staffLoginId || staff.email}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(staff.staffLoginId || staff.email)}
                            title="Copy Official Login ID"
                          >
                            Copy
                          </Button>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>{staff.personalEmail || staff.email || '—'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{staff.phoneNumber || '—'}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{staff.department || 'General'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{staff.specialization || 'Clinical Staff'}</div>
                      </td>
                      <td>
                        <StatusBadge status={staff.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {formatDate(staff.joiningDate)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <Button variant="secondary" size="sm" onClick={() => handleViewDetails(staff)}>
                            Details
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => handleResendInvite(staff.id, staff.fullName)}
                          >
                            Invite
                          </Button>
                          <Button
                            variant={staff.isActive ? 'danger' : 'primary'}
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => setStatusConfirmStaff(staff)}
                          >
                            {staff.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Staff Details / Edit Modal */}
      <Modal
        isOpen={Boolean(selectedStaffDetail)}
        onClose={() => !actionLoading && setSelectedStaffDetail(null)}
        title={selectedStaffDetail?.fullName || 'Staff Member Details'}
        subtitle={selectedStaffDetail ? `${selectedStaffDetail.staffId || ''} • ${selectedStaffDetail.role}` : ''}
        size="md"
      >
        {selectedStaffDetail && (
          !isEditing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.88rem' }}>
              <div className="ms-form-grid-2" style={{ gap: '0.85rem' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Official Login ID</div>
                  <div style={{ fontFamily: 'monospace', fontWeight: 600 }}>{selectedStaffDetail.staffLoginId || selectedStaffDetail.email}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Personal Email</div>
                  <div>{selectedStaffDetail.personalEmail || '—'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Department</div>
                  <div style={{ fontWeight: 600 }}>{selectedStaffDetail.department || 'General'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Specialization</div>
                  <div>{selectedStaffDetail.specialization || 'Clinical Staff'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Account Status</div>
                  <StatusBadge status={selectedStaffDetail.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Invitation Status</div>
                  <div style={{ fontWeight: 600 }}>{selectedStaffDetail.invitationStatus || 'INVITED'}</div>
                </div>
              </div>

              {selectedStaffDetail.notes && (
                <div style={{ padding: '0.9rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                  <div style={{ fontWeight: 700, marginBottom: '0.3rem', color: 'var(--text-main)' }}>Operational Profile Notes</div>
                  <div style={{ whiteSpace: 'pre-wrap', color: 'var(--text-secondary)' }}>{selectedStaffDetail.notes}</div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <Button variant="outline" size="sm" onClick={() => setSelectedStaffDetail(null)}>Close</Button>
                <Button variant="primary" size="sm" onClick={() => setIsEditing(true)}>Edit Details</Button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.department || ''}
                  onChange={(e) => setEditFormData((prev) => ({ ...prev, department: e.target.value }))}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Specialization</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.specialization || ''}
                  onChange={(e) => setEditFormData((prev) => ({ ...prev, specialization: e.target.value }))}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  className="form-input"
                  value={editFormData.phoneNumber || ''}
                  onChange={(e) => setEditFormData((prev) => ({ ...prev, phoneNumber: e.target.value }))}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Operational Notes</label>
                <textarea
                  rows="3"
                  className="form-textarea"
                  value={editFormData.notes || ''}
                  onChange={(e) => setEditFormData((prev) => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <Button variant="outline" size="sm" onClick={() => setIsEditing(false)} disabled={actionLoading}>Cancel</Button>
                <Button variant="primary" size="sm" onClick={handleSaveEdit} loading={actionLoading}>Save Changes</Button>
              </div>
            </div>
          )
        )}
      </Modal>

      {/* Account Status Toggle Confirm */}
      <ConfirmDialog
        isOpen={Boolean(statusConfirmStaff)}
        onClose={() => !actionLoading && setStatusConfirmStaff(null)}
        onConfirm={handleConfirmStatusChange}
        title={statusConfirmStaff?.isActive ? 'Deactivate Staff Account?' : 'Activate Staff Account?'}
        message={`This changes system login and portal access for ${statusConfirmStaff?.fullName || 'this member'} (${statusConfirmStaff?.staffId || ''}).`}
        confirmText={statusConfirmStaff?.isActive ? 'Deactivate Account' : 'Activate Account'}
        variant={statusConfirmStaff?.isActive ? 'danger' : 'primary'}
        loading={actionLoading}
      />
    </div>
  );
};

export default StaffDirectoryPage;
