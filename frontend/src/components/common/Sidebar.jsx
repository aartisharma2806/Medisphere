import React, { useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES, USER_ROLES } from '../../utils/constants';
import {
  ActivityIcon,
  BellIcon,
  CalendarIcon,
  CalendarPlusIcon,
  CheckCircleIcon,
  ClipboardCheckIcon,
  ClockIcon,
  CreditCardIcon,
  DocumentIcon,
  FlaskIcon,
  GridIcon,
  LogoutIcon,
  PillIcon,
  SettingsGearIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
} from './Icons';

export const Sidebar = ({
  collapsed = false,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const { role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isDoctorRoute = location.pathname.startsWith('/doctor');
  const isDoctor = role === USER_ROLES.DOCTOR || (isDoctorRoute && role === USER_ROLES.ADMIN);

  const isLaboratoryRoute = location.pathname.startsWith('/laboratory');
  const isLaboratory =
    role === USER_ROLES.LABORATORY ||
    role === USER_ROLES.LABORATORY_STAFF ||
    (isLaboratoryRoute && role === USER_ROLES.ADMIN);

  const isPatient = role === USER_ROLES.PATIENT;
  const isReceptionist = role === USER_ROLES.RECEPTIONIST || role === USER_ROLES.ADMIN;

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape' && onCloseMobile) onCloseMobile();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [mobileOpen, onCloseMobile]);

  const handleLogout = async () => {
    try {
      await logout();
      let loginRedirect = ROUTES.PATIENT_LOGIN;
      if (isLaboratory) {
        loginRedirect = ROUTES.LAB_LOGIN;
      } else if (isDoctor) {
        loginRedirect = ROUTES.DOCTOR_LOGIN;
      } else if (isReceptionist) {
        loginRedirect = ROUTES.RECEPTIONIST_LOGIN;
      }
      if (onCloseMobile) onCloseMobile();
      navigate(loginRedirect, { replace: true });
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const getNavItems = () => {
    if (isLaboratory) {
      return [
        { label: 'Overview', path: '/laboratory/dashboard', icon: <GridIcon /> },
        { label: 'Test Requests', path: '/laboratory/test-requests', icon: <DocumentIcon /> },
        { label: 'Sample Collection', path: '/laboratory/sample-collection', icon: <FlaskIcon /> },
        { label: 'Pending Tests', path: '/laboratory/pending-tests', icon: <ClockIcon /> },
        { label: 'In-Progress Tests', path: '/laboratory/in-progress-tests', icon: <SettingsGearIcon /> },
        { label: 'Completed Tests', path: '/laboratory/completed-tests', icon: <CheckCircleIcon /> },
        { label: 'Laboratory Reports', path: '/laboratory/reports', icon: <DocumentIcon /> },
        { label: 'Patient Records', path: '/laboratory/patients', icon: <UsersIcon /> },
        { label: 'Notifications', path: '/laboratory/notifications', icon: <BellIcon /> },
      ];
    }

    if (isDoctor) {
      return [
        { label: 'Overview', path: '/doctor/dashboard', icon: <GridIcon /> },
        { label: 'My Appointments', path: '/doctor/appointments', icon: <CalendarIcon /> },
        { label: 'My Patients', path: '/doctor/patients', icon: <UsersIcon /> },
        { label: 'Consultations', path: '/doctor/consultations', icon: <DocumentIcon /> },
        { label: 'Prescriptions', path: '/doctor/prescriptions', icon: <PillIcon /> },
        { label: 'Lab Reports', path: '/doctor/lab-reports', icon: <FlaskIcon /> },
        { label: 'My Schedule', path: '/doctor/schedule', icon: <ClockIcon /> },
        { label: 'Notifications', path: '/doctor/notifications', icon: <BellIcon /> },
      ];
    }

    if (isReceptionist) {
      const items = [
        { label: 'Overview', path: '/receptionist/dashboard', icon: <GridIcon /> },
        { label: 'Patient Registration', path: '/receptionist/patient-registration', icon: <UserPlusIcon /> },
        { label: 'Patient Directory', path: '/receptionist/patient-management', icon: <UsersIcon /> },
        { label: 'Appointments', path: '/receptionist/appointments', icon: <CalendarIcon /> },
        { label: 'Doctor Availability', path: '/receptionist/doctor-availability', icon: <ActivityIcon /> },
        { label: 'Patient Allocation', path: '/receptionist/patient-allocation', icon: <ClipboardCheckIcon /> },
        { label: 'Patient Queue', path: '/receptionist/queue', icon: <ClockIcon /> },
        { label: 'Billing', path: '/receptionist/billing', icon: <CreditCardIcon /> },
        { label: 'Notifications', path: '/receptionist/notifications', icon: <BellIcon /> },
      ];
      if (role === USER_ROLES.ADMIN || role === USER_ROLES.RECEPTIONIST) {
        items.push({ label: 'Staff Directory', path: '/receptionist/staff', icon: <UserIcon /> });
      }
      return items;
    }

    if (isPatient) {
      return [
        { label: 'Overview', path: '/patient/dashboard', icon: <GridIcon /> },
        { label: 'Book Appointment', path: '/patient/book-appointment', icon: <CalendarPlusIcon /> },
        { label: 'My Appointments', path: '/patient/appointments', icon: <CalendarIcon /> },
        { label: 'My Doctors', path: '/patient/doctors', icon: <UserPlusIcon /> },
        { label: 'Medical Records', path: '/patient/medical-records', icon: <DocumentIcon /> },
        { label: 'Prescriptions', path: '/patient/prescriptions', icon: <PillIcon /> },
        { label: 'Lab Reports', path: '/patient/lab-reports', icon: <FlaskIcon /> },
        { label: 'Billing Summary', path: '/patient/billing', icon: <CreditCardIcon /> },
        { label: 'Notifications', path: '/patient/notifications', icon: <BellIcon /> },
      ];
    }

    return [
      { label: 'Overview', path: '/patient/dashboard', icon: <GridIcon /> },
      { label: 'Book Appointment', path: '/patient/book-appointment', icon: <CalendarPlusIcon /> },
    ];
  };

  const navItems = getNavItems();

  let profilePath = '/receptionist/profile';
  let homePath = ROUTES.RECEPTIONIST_DASHBOARD;
  let workspaceTitle = 'Reception Workspace';
  let sectionLabel = 'Operations Menu';

  if (isLaboratory) {
    profilePath = '/laboratory/profile';
    homePath = ROUTES.LAB_DASHBOARD;
    workspaceTitle = 'Diagnostic Lab';
    sectionLabel = 'Laboratory Queue';
  } else if (isDoctor) {
    profilePath = '/doctor/profile';
    homePath = ROUTES.DOCTOR_DASHBOARD;
    workspaceTitle = 'Clinical Suite';
    sectionLabel = 'Clinical Menu';
  } else if (isPatient) {
    profilePath = '/patient/profile';
    homePath = ROUTES.PATIENT_DASHBOARD;
    workspaceTitle = 'Patient Portal';
    sectionLabel = 'Health Portal';
  }

  const checkItemActive = (itemPath) => {
    if (itemPath === '/receptionist/staff') {
      return location.pathname.startsWith('/receptionist/staff');
    }
    if (itemPath === '/receptionist/patient-management') {
      return location.pathname === '/receptionist/patient-management' || location.pathname === '/receptionist/patients';
    }
    if (itemPath === '/receptionist/doctor-availability') {
      return (
        location.pathname === '/receptionist/doctor-availability' ||
        location.pathname === '/receptionist/doctor-schedules' ||
        location.pathname === '/receptionist/doctors'
      );
    }
    return location.pathname === itemPath;
  };

  return (
    <>
      <div
        className={`ms-sidebar-backdrop ${mobileOpen ? 'is-visible' : ''}`.trim()}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        aria-label={`${workspaceTitle} navigation`}
        className={`ms-sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-mobile-open' : ''}`.trim()}
      >
        {/* Top Brand Header */}
        <div className="ms-sidebar-brand">
          <NavLink
            to={homePath}
            onClick={onCloseMobile}
            className="ms-sidebar-logo"
            aria-label={`MediSphere ${workspaceTitle} Home`}
          >
            <div className="ms-sidebar-mark">M+</div>
            {!collapsed && (
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span
                  style={{
                    fontSize: '1.1rem',
                    fontWeight: 800,
                    color: '#FFFFFF',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.1,
                  }}
                >
                  Medi<span style={{ color: 'var(--primary-500)' }}>Sphere</span>
                </span>
                <span style={{ fontSize: '0.72rem', fontWeight: 500, color: '#94A3B8', marginTop: '2px' }}>
                  {workspaceTitle}
                </span>
              </div>
            )}
          </NavLink>
        </div>

        {/* Navigation Links */}
        <nav className="ms-sidebar-nav" aria-label="Workspace sections">
          {!collapsed && <div className="ms-sidebar-section-label">{sectionLabel}</div>}
          {navItems.map((item) => {
            const active = checkItemActive(item.path);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onCloseMobile}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={`ms-sidebar-link ${active ? 'is-active' : ''}`.trim()}
                style={collapsed ? { justifyContent: 'center', padding: '0.7rem' } : undefined}
              >
                <span className="ms-sidebar-link-icon">{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Pinned Bottom Profile & Logout */}
        <div className="ms-sidebar-footer">
          <NavLink
            to={profilePath}
            onClick={onCloseMobile}
            title={collapsed ? 'My Profile' : undefined}
            aria-label="My Profile"
            aria-current={location.pathname === profilePath ? 'page' : undefined}
            className={`ms-sidebar-link ${location.pathname === profilePath ? 'is-active' : ''}`.trim()}
            style={collapsed ? { justifyContent: 'center', padding: '0.7rem' } : undefined}
          >
            <span className="ms-sidebar-link-icon">
              <UserIcon />
            </span>
            {!collapsed && <span>My Profile</span>}
          </NavLink>

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            aria-label="Sign Out"
            className="ms-sidebar-logout"
            style={collapsed ? { justifyContent: 'center', padding: '0.7rem' } : undefined}
          >
            <LogoutIcon />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
