import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { USER_ROLES } from '../../utils/constants';
import Sidebar from '../common/Sidebar';
import WorkspaceHeader from './WorkspaceHeader';
import Navbar from '../common/Navbar';
import Footer from '../common/Footer';

export const DashboardLayout = () => {
  const { role } = useAuth();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const isPatient = role === USER_ROLES.PATIENT;

  const isDoctorRoute = location.pathname.startsWith('/doctor');
  const isDoctor = role === USER_ROLES.DOCTOR || (isDoctorRoute && role === USER_ROLES.ADMIN);

  const isLaboratoryRoute = location.pathname.startsWith('/laboratory');
  const isLaboratory =
    role === USER_ROLES.LABORATORY ||
    role === USER_ROLES.LABORATORY_STAFF ||
    (isLaboratoryRoute && role === USER_ROLES.ADMIN);

  const isReceptionistOrAdmin =
    !isDoctor &&
    !isLaboratory &&
    !isPatient &&
    (location.pathname.startsWith('/receptionist') ||
      role === USER_ROLES.RECEPTIONIST ||
      role === USER_ROLES.ADMIN);

  const handleToggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 1024) {
      setMobileDrawerOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  let workspace = null;
  if (isPatient) workspace = 'patient';
  else if (isLaboratory) workspace = 'laboratory';
  else if (isDoctor) workspace = 'doctor';
  else if (isReceptionistOrAdmin) workspace = 'receptionist';

  if (workspace) {
    return (
      <div className="ms-shell">
        <Sidebar
          collapsed={sidebarCollapsed}
          mobileOpen={mobileDrawerOpen}
          onCloseMobile={() => setMobileDrawerOpen(false)}
        />
        <div className="ms-main-wrap">
          <WorkspaceHeader workspace={workspace} onToggleSidebar={handleToggleSidebar} />
          <main className="ms-main-content">
            <Outlet />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)' }}>
      <Navbar />
      <div style={{ display: 'flex', flex: 1 }}>
        <Sidebar collapsed={false} mobileOpen={mobileDrawerOpen} onCloseMobile={() => setMobileDrawerOpen(false)} />
        <main className="ms-main-content" style={{ flex: 1 }}>
          <Outlet />
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default DashboardLayout;
