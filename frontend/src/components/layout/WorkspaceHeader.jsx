import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import { patientService } from '../../services/patientService';
import { receptionistService } from '../../services/receptionistService';
import { doctorService } from '../../services/doctorService';
import { laboratoryService } from '../../services/laboratoryService';
import {
  BellIcon,
  ChevronDownIcon,
  LogoutIcon,
  MenuIcon,
  RefreshIcon,
  SearchIcon,
} from '../common/Icons';

const WORKSPACE_CONFIGS = {
  patient: {
    section: 'Health Portal',
    subtitle: 'Patient Care Portal',
    roleLabel: 'Patient Account',
    fallbackName: 'Patient',
    fallbackInitials: 'PT',
    fallbackEmail: 'patient@medisphere.org',
    searchPlaceholder: 'Search appointments, doctors, prescriptions...',
    searchTarget: '/patient/appointments',
    notifTitle: 'Health Alerts',
    notifEmptyText: 'No recent portal alerts yet.',
    notifFooterLabel: 'View All Notifications →',
    notifFooterPath: '/patient/notifications',
    logoutLabel: 'Sign out of Portal',
    logoutRedirect: ROUTES.PATIENT_LOGIN,
    badgeBg: '#CCFBF1',
    badgeText: '#0F766E',
    bellDotColor: '#0D9488',
    profileLinks: [
      { label: 'My Profile & Details', path: '/patient/profile' },
      { label: 'My Appointments', path: '/patient/appointments' },
      { label: 'Medical Records', path: '/patient/medical-records' },
      { label: 'Billing Summary', path: '/patient/billing' },
    ],
    routeTitles: {
      '/patient/dashboard': { section: 'Health Portal', title: 'Overview' },
      '/patient/book-appointment': { section: 'Appointments', title: 'Book Appointment' },
      '/patient/appointments': { section: 'Appointments', title: 'My Appointments' },
      '/patient/doctors': { section: 'Care Team', title: 'My Doctors' },
      '/patient/medical-records': { section: 'Clinical Records', title: 'Medical Records' },
      '/patient/records': { section: 'Clinical Records', title: 'Medical Records' },
      '/patient/prescriptions': { section: 'Pharmacy', title: 'Prescriptions' },
      '/patient/lab-reports': { section: 'Diagnostics', title: 'Lab Reports' },
      '/patient/billing': { section: 'Billing', title: 'Billing Summary' },
      '/patient/notifications': { section: 'Workspace', title: 'Notifications' },
      '/patient/complete-profile': { section: 'Intake', title: 'Profile Details' },
      '/patient/link-walkin': { section: 'Records', title: 'Link Walk-In Record' },
      '/patient/profile': { section: 'Settings', title: 'My Profile' },
    },
  },
  receptionist: {
    section: 'Operations',
    subtitle: 'Front Desk Operations',
    roleLabel: 'Receptionist',
    fallbackName: 'Reception Desk',
    fallbackInitials: 'RD',
    fallbackEmail: 'receptionist@medisphere.org',
    searchPlaceholder: 'Search patient, ID, phone, or appointment...',
    searchTarget: '/receptionist/patient-management',
    notifTitle: 'Operations Alerts',
    notifEmptyText: 'All caught up. No new operational alerts.',
    notifFooterLabel: 'Open Notifications Center →',
    notifFooterPath: '/receptionist/notifications',
    logoutLabel: 'Sign Out',
    logoutRedirect: ROUTES.RECEPTIONIST_LOGIN,
    badgeBg: '#F0FDFA',
    badgeText: '#0F766E',
    bellDotColor: '#DC2626',
    profileLinks: [
      { label: 'My Profile & Station', path: '/receptionist/profile' },
      { label: 'Notifications Center', path: '/receptionist/notifications' },
      { label: 'Staff Directory', path: '/receptionist/staff' },
    ],
    routeTitles: {
      '/receptionist/dashboard': { section: 'Operations', title: 'Overview' },
      '/receptionist/patient-registration': { section: 'Operations', title: 'Patient Registration' },
      '/receptionist/patient-management': { section: 'Operations', title: 'Patient Directory' },
      '/receptionist/patients': { section: 'Operations', title: 'Patient Directory' },
      '/receptionist/appointments': { section: 'Operations', title: 'Appointments' },
      '/receptionist/doctor-availability': { section: 'Operations', title: 'Doctor Availability' },
      '/receptionist/doctor-schedules': { section: 'Operations', title: 'Doctor Schedules' },
      '/receptionist/doctors': { section: 'Operations', title: 'Doctor Directory' },
      '/receptionist/patient-allocation': { section: 'Operations', title: 'Patient Allocation' },
      '/receptionist/queue': { section: 'Operations', title: 'Patient Queue' },
      '/receptionist/billing': { section: 'Operations', title: 'Billing Coordination' },
      '/receptionist/notifications': { section: 'Operations', title: 'Notifications Center' },
      '/receptionist/profile': { section: 'Preferences', title: 'My Profile' },
      '/receptionist/staff/add': { section: 'Staff Admin', title: 'Add Staff Member' },
    },
  },
  doctor: {
    section: 'Clinical',
    subtitle: 'Attending Physician',
    roleLabel: 'Clinical Doctor',
    fallbackName: 'Physician',
    fallbackInitials: 'DR',
    fallbackEmail: 'doctor@medisphere.org',
    searchPlaceholder: 'Search patient, ID, history, or record...',
    searchTarget: '/doctor/patients',
    notifTitle: 'Clinical Alerts',
    notifEmptyText: 'No new clinical alerts or patient queue arrivals.',
    notifFooterLabel: 'View All Notifications →',
    notifFooterPath: '/doctor/notifications',
    logoutLabel: 'Sign Out',
    logoutRedirect: ROUTES.DOCTOR_LOGIN,
    badgeBg: '#EEF2FF',
    badgeText: '#3730A3',
    bellDotColor: '#0D9488',
    profileLinks: [
      { label: 'My Profile & Credentials', path: '/doctor/profile' },
      { label: 'My Practice Schedule', path: '/doctor/schedule' },
      { label: 'Clinical Notifications', path: '/doctor/notifications' },
    ],
    routeTitles: {
      '/doctor/dashboard': { section: 'Clinical', title: 'Overview' },
      '/doctor/appointments': { section: 'Clinical', title: 'My Appointments' },
      '/doctor/patients': { section: 'Clinical', title: 'My Patients' },
      '/doctor/consultations': { section: 'Clinical', title: 'Consultations' },
      '/doctor/prescriptions': { section: 'Clinical', title: 'Prescriptions' },
      '/doctor/lab-reports': { section: 'Diagnostics', title: 'Lab Reports' },
      '/doctor/schedule': { section: 'Practice', title: 'My Schedule' },
      '/doctor/notifications': { section: 'Workspace', title: 'Notifications' },
      '/doctor/profile': { section: 'Practitioner', title: 'My Profile' },
    },
  },
  laboratory: {
    section: 'Diagnostics',
    subtitle: 'Diagnostic Specialist',
    roleLabel: 'Diagnostic Laboratory',
    fallbackName: 'Lab Specialist',
    fallbackInitials: 'LB',
    fallbackEmail: 'laboratory@medisphere.org',
    searchPlaceholder: 'Search test, patient code, or barcode...',
    searchTarget: '/laboratory/test-requests',
    notifTitle: 'Lab Alerts & STAT Orders',
    notifEmptyText: 'No new STAT orders or critical alerts.',
    notifFooterLabel: 'View All Notifications →',
    notifFooterPath: '/laboratory/notifications',
    logoutLabel: 'Sign out of Laboratory',
    logoutRedirect: ROUTES.LAB_LOGIN,
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    bellDotColor: '#0D9488',
    profileLinks: [
      { label: 'My Profile & Unit', path: '/laboratory/profile' },
      { label: 'Test Requests Queue', path: '/laboratory/test-requests' },
      { label: 'Lab Notifications', path: '/laboratory/notifications' },
    ],
    routeTitles: {
      '/laboratory/dashboard': { section: 'Diagnostics', title: 'Overview' },
      '/laboratory/test-requests': { section: 'Diagnostics', title: 'Test Requests' },
      '/laboratory/sample-collection': { section: 'Phlebotomy', title: 'Sample Collection' },
      '/laboratory/pending-tests': { section: 'Processing', title: 'Pending Tests' },
      '/laboratory/in-progress-tests': { section: 'Workbench', title: 'In-Progress Tests' },
      '/laboratory/completed-tests': { section: 'Verification', title: 'Completed Tests' },
      '/laboratory/reports': { section: 'Diagnostics', title: 'Laboratory Reports' },
      '/laboratory/patients': { section: 'Directory', title: 'Patient Records' },
      '/laboratory/notifications': { section: 'Operations', title: 'Notifications' },
      '/laboratory/profile': { section: 'Staff', title: 'My Profile' },
    },
  },
};

export const WorkspaceHeader = ({
  workspace = 'receptionist',
  onToggleSidebar,
}) => {
  const config = WORKSPACE_CONFIGS[workspace] || WORKSPACE_CONFIGS.receptionist;
  const { user, profile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [patientData, setPatientData] = useState(null);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoadingNotifications(true);
      if (workspace === 'receptionist') {
        const data = await receptionistService.getNotifications();
        setNotifications(Array.isArray(data) ? data : []);
      } else if (workspace === 'doctor') {
        const data = await doctorService.getNotifications();
        setNotifications(Array.isArray(data) ? data : []);
      } else if (workspace === 'laboratory') {
        const data = await laboratoryService.getNotifications();
        setNotifications(Array.isArray(data) ? data : []);
      } else if (workspace === 'patient') {
        const dash = await patientService.getDashboard();
        const items = [];
        if (dash?.isProfileComplete === false) {
          items.push({
            id: 'complete-profile-alert',
            title: 'Complete Your Patient Profile',
            message: 'Add emergency contact & demographic info for faster clinic intake.',
            severity: 'WARNING',
          });
        }
        (dash?.recentActivities || []).slice(0, 5).forEach((act, idx) => {
          items.push({
            id: act.referenceId || `act-${idx}`,
            title: act.title || act.activityType || 'Portal Update',
            message: act.description || act.status || 'Updated in your medical record.',
            severity: act.status === 'CANCELLED' ? 'DANGER' : 'INFO',
            createdAt: act.timestamp,
          });
        });
        setNotifications(items);
      }
    } catch (err) {
      console.warn(`[WorkspaceHeader:${workspace}] Notifications unavailable:`, err?.message);
    } finally {
      setLoadingNotifications(false);
    }
  }, [workspace]);

  useEffect(() => {
    if (workspace === 'patient') {
      patientService
        .getProfile()
        .then((res) => setPatientData(res))
        .catch(() => {});
    }
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 60000);
    return () => clearInterval(timer);
  }, [workspace, fetchNotifications]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setNotificationsOpen(false);
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`${config.searchTarget}?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate(config.logoutRedirect, { replace: true });
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const getBreadcrumbs = () => {
    const exact = config.routeTitles[location.pathname];
    if (exact) return exact;
    if (workspace === 'receptionist' && location.pathname.startsWith('/receptionist/staff')) {
      return { section: 'Staff Admin', title: 'Staff Directory' };
    }
    return { section: config.section, title: 'Overview' };
  };

  const rawFullName =
    (workspace === 'patient' && patientData?.fullName) ||
    (profile?.firstName && profile?.lastName
      ? `${profile.firstName} ${profile.lastName}`
      : profile?.firstName) ||
    (user?.user_metadata?.first_name && user?.user_metadata?.last_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name}`
      : user?.user_metadata?.full_name) ||
    config.fallbackName;

  const displayName =
    workspace === 'doctor' && rawFullName !== config.fallbackName && !/^dr\./i.test(rawFullName)
      ? `Dr. ${rawFullName}`
      : rawFullName;

  const initialsBase = workspace === 'doctor' ? rawFullName.replace(/^Dr\.\s*/i, '') : displayName;
  const initials = initialsBase
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase() || config.fallbackInitials;

  const email = profile?.email || user?.email || config.fallbackEmail;
  const { section, title } = getBreadcrumbs();
  const unreadCount = notifications.filter((n) => !n.read && !n.isRead).length;

  return (
    <header className="ms-header">
      {/* Left: Navigation Toggle & Breadcrumbs */}
      <div className="ms-header-left">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle workspace navigation sidebar"
          className="ms-header-icon-btn"
        >
          <MenuIcon size={18} />
        </button>

        <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0, overflow: 'hidden' }}>
          <span style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            {section}
          </span>
          <span aria-hidden="true" style={{ color: 'var(--border-strong)', fontSize: '0.85rem' }}>/</span>
          <span
            aria-current="page"
            style={{
              fontSize: '0.9rem',
              fontWeight: 700,
              color: 'var(--navy-900)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {title}
          </span>
        </nav>

        {workspace === 'patient' && (
          <span
            className="ms-header-id-pill"
            style={{
              marginLeft: '0.35rem',
              padding: '0.2rem 0.65rem',
              borderRadius: '999px',
              backgroundColor: 'var(--primary-50)',
              border: '1px solid var(--primary-200)',
              color: 'var(--primary-700)',
              fontSize: '0.76rem',
              fontWeight: 700,
              fontFamily: 'monospace',
              whiteSpace: 'nowrap',
            }}
          >
            ID: {patientData?.patientCode || 'PAT-PORTAL'}
          </span>
        )}
      </div>

      {/* Center: Global Search */}
      <form onSubmit={handleSearchSubmit} className="ms-header-search" role="search">
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '0.75rem',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
            display: 'flex',
            pointerEvents: 'none',
          }}
        >
          <SearchIcon size={15} />
        </span>
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={config.searchPlaceholder}
          aria-label={config.searchPlaceholder}
          className="ms-header-search-input"
        />
      </form>

      {/* Right: Alerts & User Menu */}
      <div className="ms-header-actions">
        {/* Notifications Bell */}
        <div ref={notifRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((prev) => !prev);
              setProfileMenuOpen(false);
            }}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} alerts` : ''}`}
            aria-expanded={notificationsOpen}
            aria-haspopup="menu"
            className={`ms-header-icon-btn ${notificationsOpen ? 'is-open' : ''}`.trim()}
          >
            <BellIcon size={18} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '5px',
                  right: '5px',
                  minWidth: '16px',
                  height: '16px',
                  padding: '0 4px',
                  borderRadius: '999px',
                  backgroundColor: config.bellDotColor,
                  color: '#FFFFFF',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1.5px solid #FFFFFF',
                }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="ms-popover ms-popover-notif" role="region" aria-label={config.notifTitle}>
              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderBottom: '1px solid var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: '#F8FAFC',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--navy-900)' }}>
                    {config.notifTitle}
                  </span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      backgroundColor: config.badgeBg,
                      color: config.badgeText,
                      padding: '0.12rem 0.5rem',
                      borderRadius: '999px',
                    }}
                  >
                    {unreadCount} active
                  </span>
                </div>
                <button
                  type="button"
                  onClick={fetchNotifications}
                  aria-label="Refresh notifications"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.76rem' }}
                >
                  <RefreshIcon size={13} /> Refresh
                </button>
              </div>

              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {loadingNotifications ? (
                  <div style={{ padding: '1.75rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Checking latest alerts...
                  </div>
                ) : notifications.length === 0 ? (
                  <div style={{ padding: '1.75rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {config.notifEmptyText}
                  </div>
                ) : (
                  notifications.slice(0, 5).map((n, idx) => {
                    const sev = String(n.severity || 'INFO').toUpperCase();
                    const dotColor =
                      sev === 'DANGER' || sev === 'CRITICAL'
                        ? '#DC2626'
                        : sev === 'WARNING'
                        ? '#D97706'
                        : '#0D9488';

                    return (
                      <div
                        key={n.id || idx}
                        style={{
                          padding: '0.75rem 1rem',
                          borderBottom: idx < Math.min(notifications.length, 5) - 1 ? '1px solid var(--bg-subtle)' : 'none',
                          display: 'flex',
                          gap: '0.65rem',
                          alignItems: 'flex-start',
                        }}
                      >
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: dotColor,
                            marginTop: '6px',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--navy-900)' }}>{n.title}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.15rem', lineHeight: 1.4 }}>
                            {n.message}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div style={{ padding: '0.65rem 1rem', borderTop: '1px solid var(--border-color)', backgroundColor: '#F8FAFC', textAlign: 'center' }}>
                <Link
                  to={config.notifFooterPath}
                  onClick={() => setNotificationsOpen(false)}
                  style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-700)' }}
                >
                  {config.notifFooterLabel}
                </Link>
              </div>
            </div>
          )}
        </div>

        <div aria-hidden="true" style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-color)' }} />

        {/* Profile Dropdown */}
        <div ref={profileRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => {
              setProfileMenuOpen((prev) => !prev);
              setNotificationsOpen(false);
            }}
            aria-label="Open account menu"
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.28rem 0.45rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid transparent',
              backgroundColor: profileMenuOpen ? 'var(--bg-subtle)' : 'transparent',
              cursor: 'pointer',
              transition: 'var(--transition)',
            }}
          >
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--navy-900), var(--primary-600))',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.82rem',
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div className="ms-header-user-meta" style={{ textAlign: 'left', lineHeight: 1.25 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--navy-900)' }}>{displayName}</div>
              <div style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--primary-700)' }}>{config.subtitle}</div>
            </div>
            <ChevronDownIcon size={15} />
          </button>

          {profileMenuOpen && (
            <div className="ms-popover ms-popover-profile" role="menu">
              <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid var(--border-color)', backgroundColor: '#F8FAFC' }}>
                <div style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--navy-900)' }}>{displayName}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.15rem', wordBreak: 'break-word' }}>{email}</div>
                <span
                  style={{
                    display: 'inline-block',
                    marginTop: '0.45rem',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '0.15rem 0.55rem',
                    borderRadius: '999px',
                    backgroundColor: config.badgeBg,
                    color: config.badgeText,
                  }}
                >
                  {config.roleLabel}
                </span>
              </div>

              <div style={{ padding: '0.4rem' }}>
                {config.profileLinks.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="btn btn-ghost btn-sm"
                    style={{
                      width: '100%',
                      justifyContent: 'flex-start',
                      fontWeight: 500,
                      color: 'var(--text-main)',
                    }}
                  >
                    {item.label}
                  </Link>
                ))}
                <div style={{ height: '1px', backgroundColor: 'var(--border-color)', margin: '0.35rem 0' }} />
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="btn btn-ghost btn-sm"
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    fontWeight: 600,
                    color: 'var(--danger)',
                  }}
                >
                  <LogoutIcon size={15} />
                  {config.logoutLabel}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default WorkspaceHeader;

