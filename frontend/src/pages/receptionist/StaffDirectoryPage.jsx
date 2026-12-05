import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import receptionistService from '../../services/receptionistService';

export const StaffDirectoryPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Determine active tab from URL path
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
  const [notification, setNotification] = useState(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('ALL');

  // Modal States
  const [selectedStaffDetail, setSelectedStaffDetail] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [statusConfirmStaff, setStatusConfirmStaff] = useState(null);

  // Sync tab state when location changes
  useEffect(() => {
    setActiveTab(getTabFromPath());
  }, [location.pathname]);

  // Load staff data
  const fetchData = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [staffData, invitesData, auditData] = await Promise.all([
        receptionistService.getStaffList(),
        receptionistService.getStaffInvitations().catch(() => []),
        receptionistService.getStaffAuditLogs().catch(() => []),
      ]);
      setStaffList(staffData || []);
      setInvitationsList(invitesData || []);
      setAuditLogsList(auditData || []);
    } catch (err) {
      console.error('[MediSphere] Failed to load staff directory:', err);
      setErrorMessage(err.response?.data?.message || err.message || 'Unable to load staff records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Quick stats calculations
  const totalStaff = staffList.length;
  const activeDoctors = staffList.filter(s => s.role === 'DOCTOR' && s.isActive).length;
  const activeLab = staffList.filter(s => (s.role === 'LABORATORY' || s.role === 'LABORATORY_STAFF') && s.isActive).length;
  const activeRec = staffList.filter(s => s.role === 'RECEPTIONIST' && s.isActive).length;
  const pendingInvites = staffList.filter(s => s.invitationStatus === 'INVITED' || s.invitationStatus === 'PENDING_SETUP').length;

  // Filtered staff list
  const filteredStaff = staffList.filter((s) => {
    // Tab filter
    if (activeTab === 'DOCTORS' && s.role !== 'DOCTOR') return false;
    if (activeTab === 'LABORATORY' && s.role !== 'LABORATORY' && s.role !== 'LABORATORY_STAFF') return false;
    if (activeTab === 'RECEPTIONISTS' && s.role !== 'RECEPTIONIST') return false;
    if (activeTab === 'STATUS') {
      if (selectedStatusFilter === 'ACTIVE' && !s.isActive) return false;
      if (selectedStatusFilter === 'DEACTIVATED' && s.isActive) return false;
    }

    // Department filter
    if (selectedDepartment !== 'ALL' && s.department !== selectedDepartment) {
      return false;
    }

    // Status filter
    if (selectedStatusFilter !== 'ALL' && activeTab !== 'STATUS') {
      if (selectedStatusFilter === 'ACTIVE' && !s.isActive) return false;
      if (selectedStatusFilter === 'DEACTIVATED' && s.isActive) return false;
      if (selectedStatusFilter === 'PENDING' && s.invitationStatus === 'ACCEPTED') return false;
    }

    // Text search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = (s.fullName || '').toLowerCase().includes(q);
      const matchStaffId = (s.staffId || '').toLowerCase().includes(q);
      const matchLoginId = (s.staffLoginId || s.email || '').toLowerCase().includes(q);
      const matchPersonalEmail = (s.personalEmail || '').toLowerCase().includes(q);
      const matchDept = (s.department || '').toLowerCase().includes(q);
      const matchSpec = (s.specialization || '').toLowerCase().includes(q);
      return matchName || matchStaffId || matchLoginId || matchPersonalEmail || matchDept || matchSpec;
    }

    return true;
  });

  // Unique departments for filter
  const allDepartments = Array.from(new Set(staffList.map(s => s.department).filter(Boolean)));

  // Navigation tab handler
  const handleTabChange = (tab, path) => {
    setActiveTab(tab);
    navigate(path);
  };

  // Resend invitation handler
  const handleResendInvite = async (staffId, staffName) => {
    setActionLoading(true);
    setNotification(null);
    try {
      const result = await receptionistService.resendStaffInvitation(staffId);
      setNotification({
        type: 'success',
        title: 'Invitation Dispatched',
        message: result?.invitationDeliveryNote || `Invitation successfully sent to ${staffName}.`,
        link: result?.invitationLink
      });
      fetchData();
    } catch (err) {
      console.error('Failed to resend invite:', err);
      setNotification({
        type: 'error',
        title: 'Invitation Failed',
        message: err.response?.data?.message || err.message || 'Could not send invitation.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle active/inactive status
  const handleConfirmStatusChange = async () => {
    if (!statusConfirmStaff) return;
    setActionLoading(true);
    setNotification(null);
    try {
      const newStatus = !statusConfirmStaff.isActive;
      await receptionistService.updateStaffStatus(statusConfirmStaff.id, newStatus);
      setNotification({
        type: 'success',
        title: `Account ${newStatus ? 'Activated' : 'Deactivated'}`,
        message: `Staff member ${statusConfirmStaff.fullName} (${statusConfirmStaff.staffId}) is now ${newStatus ? 'active' : 'deactivated'}.`
      });
      setStatusConfirmStaff(null);
      fetchData();
    } catch (err) {
      console.error('Status update failed:', err);
      setNotification({
        type: 'error',
        title: 'Status Update Failed',
        message: err.response?.data?.message || err.message || 'Failed to change staff status.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Open detail modal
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

  // Save edit changes
  const handleSaveEdit = async () => {
    if (!selectedStaffDetail) return;
    setActionLoading(true);
    try {
      await receptionistService.updateStaff(selectedStaffDetail.id, editFormData);
      setNotification({
        type: 'success',
        title: 'Profile Updated',
        message: `Staff details for ${selectedStaffDetail.fullName} updated successfully.`
      });
      setSelectedStaffDetail(null);
      setIsEditing(false);
      fetchData();
    } catch (err) {
      console.error('Failed to update staff:', err);
      setNotification({
        type: 'error',
        title: 'Update Error',
        message: err.response?.data?.message || err.message || 'Could not save profile changes.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setNotification({
      type: 'info',
      title: 'Copied',
      message: `Copied to clipboard: ${text}`
    });
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      
      {/* Page Header */}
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
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Hospital Administration</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>/</span>
            <span style={{ color: 'var(--primary-700)', fontSize: '0.85rem', fontWeight: 600 }}>Staff Management</span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
            Hospital Staff Administration
          </h1>
          <p style={{ margin: '0.35rem 0 0', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Comprehensive directory of hospital doctors, laboratory technicians, and receptionists with real-time status control.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <Button variant="outline" onClick={fetchData} disabled={loading}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.4rem' }}>
              <path d="M23 4v6h-6" />
              <path d="M1 20v-6h6" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            Refresh
          </Button>

          <Link to="/receptionist/staff/add">
            <Button variant="primary">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.4rem' }}>
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Add New Staff
            </Button>
          </Link>
        </div>
      </div>

      {/* Notifications / Action Alert */}
      {notification && (
        <div style={{
          padding: '1rem 1.25rem',
          borderRadius: 'var(--radius-md)',
          backgroundColor: notification.type === 'error' ? '#fef2f2' : (notification.type === 'info' ? '#eff6ff' : '#f0fdf4'),
          border: `1px solid ${notification.type === 'error' ? '#fecaca' : (notification.type === 'info' ? '#bfdbfe' : '#bbf7d0')}`,
          color: notification.type === 'error' ? '#991b1b' : (notification.type === 'info' ? '#1e40af' : '#166534'),
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem'
        }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{notification.title}</div>
            <div style={{ fontSize: '0.85rem', marginTop: '0.2rem' }}>{notification.message}</div>
            {notification.link && (
              <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Action Link:</span>
                <code style={{ fontSize: '0.75rem', padding: '0.2rem 0.4rem', backgroundColor: '#ffffff', borderRadius: '4px' }}>
                  {notification.link}
                </code>
                <Button size="small" variant="outline" onClick={() => copyToClipboard(notification.link)}>
                  Copy Link
                </Button>
              </div>
            )}
          </div>
          <button
            onClick={() => setNotification(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.25rem', color: 'inherit' }}
          >
            ×
          </button>
        </div>
      )}

      {/* Metrics Banner */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem'
      }}>
        <Card style={{ padding: '1.25rem', borderLeft: '4px solid var(--primary-600)' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Total Staff Members
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
            {totalStaff}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Across all clinical departments
          </div>
        </Card>

        <Card style={{ padding: '1.25rem', borderLeft: '4px solid #2563eb' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Active Doctors
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#2563eb', marginTop: '0.25rem' }}>
            {activeDoctors}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            OPD & Inpatient Specialists
          </div>
        </Card>

        <Card style={{ padding: '1.25rem', borderLeft: '4px solid #7c3aed' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Laboratory Staff
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#7c3aed', marginTop: '0.25rem' }}>
            {activeLab}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Technicians & Biochemists
          </div>
        </Card>

        <Card style={{ padding: '1.25rem', borderLeft: '4px solid #059669' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Front Desk Team
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#059669', marginTop: '0.25rem' }}>
            {activeRec}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Receptionists & Navigators
          </div>
        </Card>

        <Card style={{ padding: '1.25rem', borderLeft: '4px solid #d97706' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Pending Invitations
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#d97706', marginTop: '0.25rem' }}>
            {pendingInvites}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Awaiting password setup
          </div>
        </Card>
      </div>

      {/* Main Tabs Navigation */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        borderBottom: '1px solid var(--border-color)',
        overflowX: 'auto',
        paddingBottom: '2px'
      }}>
        {[
          { id: 'ALL', label: 'All Staff Members', path: '/receptionist/staff' },
          { id: 'DOCTORS', label: 'Doctors', path: '/receptionist/staff/doctors' },
          { id: 'LABORATORY', label: 'Laboratory Staff', path: '/receptionist/staff/laboratory' },
          { id: 'RECEPTIONISTS', label: 'Receptionists', path: '/receptionist/staff/receptionists' },
          { id: 'STATUS', label: 'Staff Account Status', path: '/receptionist/staff/status' },
          { id: 'INVITATIONS', label: 'Staff Invitation History', path: '/receptionist/staff/invitations' },
          { id: 'AUDIT_LOGS', label: 'Administrative Audit Logs', path: '/receptionist/staff/audit-logs' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id, tab.path)}
              style={{
                padding: '0.65rem 1.15rem',
                border: 'none',
                background: 'none',
                fontSize: '0.9rem',
                fontWeight: isActive ? 700 : 500,
                color: isActive ? 'var(--primary-700)' : 'var(--text-secondary)',
                borderBottom: isActive ? '2px solid var(--primary-700)' : '2px solid transparent',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.2s',
                marginBottom: '-2px'
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Controls: Search & Filters (Shown for directory views) */}
      {activeTab !== 'AUDIT_LOGS' && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          backgroundColor: 'var(--bg-surface)',
          padding: '1rem 1.25rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)'
        }}>
          {/* Search Bar */}
          <div style={{ flex: '1 1 320px', minWidth: '260px', position: 'relative' }}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search by name, Staff ID (DOC-1001), Official Login ID, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem 0.85rem 0.6rem 2.4rem',
                fontSize: '0.875rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Department Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Dept:</span>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              style={{
                padding: '0.55rem 0.85rem',
                fontSize: '0.85rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-surface)'
              }}
            >
              <option value="ALL">All Departments</option>
              {allDepartments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Status:</span>
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              style={{
                padding: '0.55rem 0.85rem',
                fontSize: '0.85rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-surface)'
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Accounts</option>
              <option value="DEACTIVATED">Deactivated</option>
              <option value="PENDING">Pending Setup</option>
            </select>
          </div>
        </div>
      )}

      {/* Loading Spinner */}
      {loading && (
        <div style={{ padding: '4rem', display: 'flex', justifyContent: 'center' }}>
          <LoadingSpinner size="large" />
        </div>
      )}

      {/* AUDIT LOGS TAB VIEW */}
      {!loading && activeTab === 'AUDIT_LOGS' && (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
              Administrative Staff Action Audit Trail
            </h2>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Complete chronological ledger of staff provisioning, status toggles, and invitation dispatches.
            </div>
          </div>

          {auditLogsList.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No administrative audit logs recorded yet.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>Timestamp</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>Action</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>Target Staff ID</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>Staff Name</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>Admin Actor</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogsList.map((log) => (
                    <tr key={log.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'Recent'}
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span style={{
                          padding: '0.2rem 0.55rem',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: log.action.includes('CREATED') ? '#dcfce7' : (log.action.includes('STATUS') ? '#fef9c3' : '#e0e7ff'),
                          color: log.action.includes('CREATED') ? '#15803d' : (log.action.includes('STATUS') ? '#a16207' : '#3730a3')
                        }}>
                          {log.action}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', fontWeight: 700 }}>
                        {log.targetStaffId}
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{log.targetStaffName}</td>
                      <td style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)' }}>{log.performedBy}</td>
                      <td style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)' }}>{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* 10-COLUMN STAFF DIRECTORY TABLE VIEW */}
      {!loading && activeTab !== 'AUDIT_LOGS' && (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {filteredStaff.length === 0 ? (
            <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                No staff records found
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem', marginBottom: '1.5rem' }}>
                {searchQuery ? `No results matching "${searchQuery}".` : 'No hospital personnel provisioned in this category yet.'}
              </div>
              <Link to="/receptionist/staff/add">
                <Button variant="primary">Provision First Staff Member</Button>
              </Link>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>1. Staff ID</th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>2. Full Name</th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>3. Official MediSphere Login ID</th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>4. Personal Email</th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>5. Phone</th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>6. Role</th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>7. Department</th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>8. Specialization</th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>9. Status</th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>10. Joining Date</th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700, textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStaff.map((staff) => {
                    const isDoctor = staff.role === 'DOCTOR';
                    const isLab = staff.role === 'LABORATORY' || staff.role === 'LABORATORY_STAFF';
                    const isRec = staff.role === 'RECEPTIONIST';

                    return (
                      <tr
                        key={staff.id}
                        style={{
                          borderBottom: '1px solid var(--border-color)',
                          backgroundColor: staff.isActive ? 'transparent' : '#fcfcfc',
                          transition: 'background-color 0.15s'
                        }}
                      >
                        {/* 1. Staff ID */}
                        <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap' }}>
                          <span style={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            padding: '0.2rem 0.5rem',
                            backgroundColor: '#f1f5f9',
                            borderRadius: '4px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.8rem',
                            color: '#334155'
                          }}>
                            {staff.staffId || 'N/A'}
                          </span>
                        </td>

                        {/* 2. Full Name */}
                        <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '50%',
                              backgroundColor: isDoctor ? '#dbeafe' : (isLab ? '#f3e8ff' : '#dcfce7'),
                              color: isDoctor ? '#1d4ed8' : (isLab ? '#7e22ce' : '#15803d'),
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '0.8rem'
                            }}>
                              {(staff.fullName || 'S').charAt(0)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                {isDoctor ? `Dr. ${staff.fullName}` : staff.fullName}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 3. Official MediSphere Login ID */}
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span style={{
                              fontFamily: 'monospace',
                              fontWeight: 600,
                              fontSize: '0.8rem',
                              color: 'var(--primary-700)'
                            }}>
                              {staff.staffLoginId || staff.email}
                            </span>
                            <button
                              onClick={() => copyToClipboard(staff.staffLoginId || staff.email)}
                              title="Copy Official Login ID"
                              style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: 'var(--text-muted)',
                                padding: '2px',
                                display: 'flex',
                                alignItems: 'center'
                              }}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                              </svg>
                            </button>
                          </div>
                        </td>

                        {/* 4. Personal Email */}
                        <td style={{ padding: '0.85rem 1rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                          {staff.personalEmail || staff.email || '—'}
                        </td>

                        {/* 5. Phone Number */}
                        <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                          {staff.phoneNumber || '—'}
                        </td>

                        {/* 6. Assigned Role */}
                        <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap' }}>
                          <span style={{
                            padding: '0.2rem 0.6rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            backgroundColor: isDoctor ? '#eff6ff' : (isLab ? '#faf5ff' : '#f0fdf4'),
                            color: isDoctor ? '#1e40af' : (isLab ? '#6b21a8' : '#166534'),
                            border: `1px solid ${isDoctor ? '#bfdbfe' : (isLab ? '#e9d5ff' : '#bbf7d0')}`
                          }}>
                            {isDoctor ? 'DOCTOR' : (isLab ? 'LAB STAFF' : 'RECEPTIONIST')}
                          </span>
                        </td>

                        {/* 7. Department */}
                        <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap', fontWeight: 500 }}>
                          {staff.department || 'General'}
                        </td>

                        {/* 8. Specialization */}
                        <td style={{ padding: '0.85rem 1rem', color: 'var(--text-secondary)' }}>
                          {staff.specialization || 'Clinical Staff'}
                        </td>

                        {/* 9. Account Status */}
                        <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.2rem 0.6rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            backgroundColor: staff.isActive ? '#dcfce7' : '#fee2e2',
                            color: staff.isActive ? '#15803d' : '#991b1b',
                            border: `1px solid ${staff.isActive ? '#86efac' : '#fca5a5'}`
                          }}>
                            <span style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '50%',
                              backgroundColor: staff.isActive ? '#16a34a' : '#dc2626'
                            }} />
                            {staff.isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>

                        {/* 10. Joining Date */}
                        <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          {staff.joiningDate ? new Date(staff.joiningDate).toLocaleDateString() : '—'}
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                            {/* View / Edit */}
                            <Button
                              size="small"
                              variant="outline"
                              onClick={() => handleViewDetails(staff)}
                              title="View & Edit Details"
                            >
                              Details
                            </Button>

                            {/* Resend Invitation */}
                            <Button
                              size="small"
                              variant="outline"
                              onClick={() => handleResendInvite(staff.id, staff.fullName)}
                              disabled={actionLoading}
                              title="Resend email invitation via Resend"
                            >
                              Invite
                            </Button>

                            {/* Status Toggle */}
                            <Button
                              size="small"
                              variant={staff.isActive ? 'danger' : 'primary'}
                              onClick={() => setStatusConfirmStaff(staff)}
                              disabled={actionLoading}
                              title={staff.isActive ? 'Deactivate staff account' : 'Activate staff account'}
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
      )}

      {/* CONFIRM STATUS MODAL */}
      {statusConfirmStaff && (
        <div style={modalBackdropStyle}>
          <Card style={{ maxWidth: '480px', width: '90%', padding: '1.75rem' }}>
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', fontWeight: 800, color: statusConfirmStaff.isActive ? '#dc2626' : '#16a34a' }}>
              {statusConfirmStaff.isActive ? 'Deactivate Staff Account?' : 'Reactivate Staff Account?'}
            </h3>
            <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
              {statusConfirmStaff.isActive
                ? `Deactivating ${statusConfirmStaff.fullName} (${statusConfirmStaff.staffId}) will instantly revoke their ability to log into MediSphere workspace until re-enabled.`
                : `Reactivating ${statusConfirmStaff.fullName} (${statusConfirmStaff.staffId}) will restore their full workspace access and operational privileges.`}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <Button
                variant="outline"
                onClick={() => setStatusConfirmStaff(null)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                variant={statusConfirmStaff.isActive ? 'danger' : 'primary'}
                onClick={handleConfirmStatusChange}
                disabled={actionLoading}
              >
                {actionLoading ? 'Updating...' : (statusConfirmStaff.isActive ? 'Confirm Deactivation' : 'Confirm Activation')}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* VIEW / EDIT MODAL */}
      {selectedStaffDetail && (
        <div style={modalBackdropStyle}>
          <Card style={{ maxWidth: '640px', width: '95%', maxHeight: '90vh', overflowY: 'auto', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  padding: '0.2rem 0.5rem',
                  borderRadius: '4px',
                  backgroundColor: '#f1f5f9',
                  color: '#475569'
                }}>
                  {selectedStaffDetail.staffId}
                </span>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '0.35rem 0 0' }}>
                  {selectedStaffDetail.fullName}
                </h2>
                <div style={{ color: 'var(--primary-700)', fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 600 }}>
                  {selectedStaffDetail.staffLoginId || selectedStaffDetail.email}
                </div>
              </div>
              <button
                onClick={() => setSelectedStaffDetail(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem', color: 'var(--text-muted)' }}
              >
                ×
              </button>
            </div>

            {!isEditing ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Role</div>
                    <div style={{ fontWeight: 600 }}>{selectedStaffDetail.role}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Department</div>
                    <div style={{ fontWeight: 600 }}>{selectedStaffDetail.department}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Specialization</div>
                    <div style={{ fontWeight: 600 }}>{selectedStaffDetail.specialization || 'General'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Phone Number</div>
                    <div style={{ fontWeight: 600 }}>{selectedStaffDetail.phoneNumber || '—'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Personal Email</div>
                    <div style={{ fontWeight: 600 }}>{selectedStaffDetail.personalEmail || selectedStaffDetail.email || '—'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Joining Date</div>
                    <div style={{ fontWeight: 600 }}>{selectedStaffDetail.joiningDate ? new Date(selectedStaffDetail.joiningDate).toLocaleDateString() : '—'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Account Status</div>
                    <div style={{ fontWeight: 700, color: selectedStaffDetail.isActive ? '#15803d' : '#dc2626' }}>
                      {selectedStaffDetail.isActive ? 'Active' : 'Deactivated'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Invitation Status</div>
                    <div style={{ fontWeight: 600 }}>{selectedStaffDetail.invitationStatus || 'INVITED'}</div>
                  </div>
                </div>

                {/* Structured Notes / Operational Details */}
                {selectedStaffDetail.notes && (
                  <div style={{
                    backgroundColor: 'var(--bg-secondary)',
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.85rem',
                    lineHeight: 1.6
                  }}>
                    <div style={{ fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
                      Hospital Operational Profile & Records:
                    </div>
                    <div style={{ whiteSpace: 'pre-wrap', color: 'var(--text-secondary)' }}>
                      {selectedStaffDetail.notes}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <Button variant="outline" onClick={() => setSelectedStaffDetail(null)}>
                    Close
                  </Button>
                  <Button variant="primary" onClick={() => setIsEditing(true)}>
                    Edit Details
                  </Button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                    Department
                  </label>
                  <input
                    type="text"
                    value={editFormData.department || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, department: e.target.value }))}
                    style={modalInputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                    Specialization
                  </label>
                  <input
                    type="text"
                    value={editFormData.specialization || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, specialization: e.target.value }))}
                    style={modalInputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={editFormData.phoneNumber || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                    style={modalInputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                    Operational Notes / Responsibilities
                  </label>
                  <textarea
                    rows={4}
                    value={editFormData.notes || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, notes: e.target.value }))}
                    style={{ ...modalInputStyle, resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <Button variant="outline" onClick={() => setIsEditing(false)} disabled={actionLoading}>
                    Cancel
                  </Button>
                  <Button variant="primary" onClick={handleSaveEdit} disabled={actionLoading}>
                    {actionLoading ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

    </div>
  );
};

const modalBackdropStyle = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.45)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
  backdropFilter: 'blur(3px)'
};

const modalInputStyle = {
  width: '100%',
  padding: '0.6rem 0.8rem',
  fontSize: '0.9rem',
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--border-color)',
  boxSizing: 'border-box'
};

export default StaffDirectoryPage;
