import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import patientService from '../../services/patientService';
import { ROUTES } from '../../utils/constants';

export const PatientHeader = ({ sidebarCollapsed, onToggleSidebar }) => {
  const { user, profile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [patientData, setPatientData] = useState(null);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  // Close popovers on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch trusted patient profile (for patientCode, e.g. PAT-XXXXX)
  useEffect(() => {
    let isMounted = true;
    const fetchPatientData = async () => {
      try {
        const data = await patientService.getProfile();
        if (isMounted && data) {
          setPatientData(data);
        }
      } catch (err) {
        console.warn('Could not load patient profile for header:', err.message);
      }
    };
    fetchPatientData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/patient/appointments?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate(ROUTES.PATIENT_LOGIN, { replace: true });
    } catch (err) {
      console.error('Patient logout error:', err);
    }
  };

  // Breadcrumbs mapper
  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (path.includes('/book-appointment')) return { section: 'Appointments', title: 'Book Appointment' };
    if (path.includes('/appointments')) return { section: 'Appointments', title: 'My Appointments' };
    if (path.includes('/doctors')) return { section: 'Care Team', title: 'My Doctors' };
    if (path.includes('/medical-records') || path.includes('/records')) return { section: 'Clinical Records', title: 'Medical Records' };
    if (path.includes('/prescriptions')) return { section: 'Pharmacy', title: 'Prescriptions' };
    if (path.includes('/lab-reports')) return { section: 'Diagnostics', title: 'Lab Reports' };
    if (path.includes('/billing')) return { section: 'Billing', title: 'Payments & Invoices' };
    if (path.includes('/notifications')) return { section: 'Workspace', title: 'Notifications' };
    if (path.includes('/complete-profile')) return { section: 'Intake', title: 'Complete Profile' };
    if (path.includes('/profile')) return { section: 'Settings', title: 'My Profile' };
    return { section: 'Health Portal', title: 'Overview' };
  };

  const breadcrumbs = getBreadcrumbs();

  const rawName =
    patientData?.fullName ||
    (profile?.firstName ? `${profile.firstName} ${profile.lastName || ''}`.trim() : '') ||
    user?.user_metadata?.first_name ||
    'Patient';

  const patientDisplayName = rawName;
  const patientCode = patientData?.patientCode || 'PAT-PORTAL';
  const userEmail = profile?.email || user?.email || 'patient@medisphere.org';

  const initials = rawName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'PT';

  return (
    <header
      style={{
        height: '64px',
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 1.5rem',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.03)',
      }}
    >
      {/* Left: Sidebar Toggle & Breadcrumbs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '34px',
            height: '34px',
            borderRadius: '6px',
            border: '1px solid #e2e8f0',
            backgroundColor: '#ffffff',
            color: '#475569',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#f1f5f9';
            e.currentTarget.style.color = '#0f172a';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#ffffff';
            e.currentTarget.style.color = '#475569';
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* Breadcrumbs */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
          <span style={{ color: '#94a3b8', fontWeight: 500 }}>{breadcrumbs.section}</span>
          <span style={{ color: '#cbd5e1' }}>/</span>
          <span style={{ color: '#0f172a', fontWeight: 600 }}>{breadcrumbs.title}</span>
        </nav>
      </div>

      {/* Center: Global Quick Search */}
      <div style={{ flex: 1, maxWidth: '420px', margin: '0 2rem' }}>
        <form onSubmit={handleGlobalSearch} style={{ position: 'relative', width: '100%' }}>
          <span
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#94a3b8',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Search appointments, doctors, prescriptions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              height: '36px',
              paddingLeft: '36px',
              paddingRight: '64px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
              fontSize: '0.875rem',
              color: '#0f172a',
              outline: 'none',
              transition: 'all 0.15s ease',
            }}
            onFocus={(e) => {
              e.target.style.backgroundColor = '#ffffff';
              e.target.style.borderColor = '#0d9488';
              e.target.style.boxShadow = '0 0 0 3px rgba(13, 148, 136, 0.12)';
            }}
            onBlur={(e) => {
              e.target.style.backgroundColor = '#f8fafc';
              e.target.style.borderColor = '#e2e8f0';
              e.target.style.boxShadow = 'none';
            }}
          />
          <span
            style={{
              position: 'absolute',
              right: '8px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '0.7rem',
              fontWeight: 600,
              color: '#94a3b8',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              padding: '2px 6px',
              borderRadius: '4px',
            }}
          >
            Enter ↵
          </span>
        </form>
      </div>

      {/* Right: Notifications & Patient Profile Dropdown */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        {/* Patient ID Pill */}
        {patientCode && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '4px 8px',
              borderRadius: '6px',
              backgroundColor: '#f0fdfa',
              color: '#0f766e',
              border: '1px solid #99f6e4',
              letterSpacing: '0.02em',
            }}
          >
            ID: {patientCode}
          </span>
        )}

        {/* Notifications Popover */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            title="Patient Notifications"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: notificationsOpen ? '#f1f5f9' : '#ffffff',
              color: '#475569',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              position: 'relative',
              transition: 'all 0.15s ease',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </button>

          {/* Notifications Dropdown Panel */}
          {notificationsOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: '44px',
                width: '320px',
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                zIndex: 60,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#f8fafc',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f172a' }}>Health Alerts</span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    backgroundColor: '#ccfbf1',
                    color: '#0f766e',
                    padding: '1px 6px',
                    borderRadius: '9999px',
                  }}
                >
                  Active
                </span>
              </div>

              <div style={{ padding: '1.25rem 1rem', textAlign: 'center', color: '#64748b', fontSize: '0.825rem' }}>
                No new unread health notifications.
              </div>

              <div
                style={{
                  padding: '0.6rem 1rem',
                  borderTop: '1px solid #e2e8f0',
                  textAlign: 'center',
                  backgroundColor: '#f8fafc',
                }}
              >
                <Link
                  to="/patient/notifications"
                  onClick={() => setNotificationsOpen(false)}
                  style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0d9488', textDecoration: 'none' }}
                >
                  View All Notifications →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Patient Profile Dropdown */}
        <div style={{ position: 'relative' }} ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              padding: '0.35rem 0.65rem',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: profileOpen ? '#f1f5f9' : '#ffffff',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            {/* Avatar Initials */}
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '6px',
                backgroundColor: '#0d9488',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.8rem',
                letterSpacing: '0.02em',
              }}
            >
              {initials}
            </div>

            <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
              <div style={{ fontSize: '0.825rem', fontWeight: 700, color: '#0f172a' }}>{patientDisplayName}</div>
              <div style={{ fontSize: '0.72rem', color: '#0d9488', fontWeight: 600 }}>Health Portal</div>
            </div>

            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#64748b"
              strokeWidth="2"
              style={{
                transform: profileOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.15s ease',
              }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {/* Profile Menu Dropdown */}
          {profileOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: '44px',
                width: '240px',
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                zIndex: 60,
                padding: '0.5rem 0',
              }}
            >
              <div style={{ padding: '0.6rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>{patientDisplayName}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', wordBreak: 'break-all' }}>{userEmail}</div>
                <span
                  style={{
                    display: 'inline-block',
                    marginTop: '0.35rem',
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    backgroundColor: '#e6fffa',
                    color: '#0d9488',
                    padding: '2px 8px',
                    borderRadius: '4px',
                  }}
                >
                  Patient Account
                </span>
              </div>

              <Link
                to="/patient/profile"
                onClick={() => setProfileOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.6rem 1rem',
                  fontSize: '0.825rem',
                  color: '#334155',
                  textDecoration: 'none',
                  transition: 'background-color 0.1s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                My Profile & Details
              </Link>

              <Link
                to="/patient/appointments"
                onClick={() => setProfileOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.6rem 1rem',
                  fontSize: '0.825rem',
                  color: '#334155',
                  textDecoration: 'none',
                  transition: 'background-color 0.1s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                My Appointments
              </Link>

              <Link
                to="/patient/medical-records"
                onClick={() => setProfileOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.6rem 1rem',
                  fontSize: '0.825rem',
                  color: '#334155',
                  textDecoration: 'none',
                  transition: 'background-color 0.1s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
                Medical Records
              </Link>

              <Link
                to="/patient/billing"
                onClick={() => setProfileOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.6rem 1rem',
                  fontSize: '0.825rem',
                  color: '#334155',
                  textDecoration: 'none',
                  transition: 'background-color 0.1s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="1" x2="12" y2="23" />
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
                Billing & Invoices
              </Link>

              <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '0.35rem 0' }} />

              <button
                type="button"
                onClick={handleLogout}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.6rem 1rem',
                  fontSize: '0.825rem',
                  color: '#dc2626',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background-color 0.1s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#fef2f2')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Sign out of Portal
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default PatientHeader;

