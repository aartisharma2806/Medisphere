import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { USER_ROLES } from '../../utils/constants';
import Sidebar from '../common/Sidebar';
import ReceptionistHeader from './ReceptionistHeader';
import DoctorHeader from './DoctorHeader';
import LaboratoryHeader from './LaboratoryHeader';
import PatientHeader from './PatientHeader';
import Navbar from '../common/Navbar';
import Footer from '../common/Footer';

export const DashboardLayout = () => {
  const { role } = useAuth();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => !prev);
  };

  // Enterprise SaaS Full-Height Layout for Patient Health Portal
  if (isPatient) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc' }}>
        {/* Navy Blue Full-Height Collapsible Sidebar */}
        <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />

        {/* Right Main Column (Patient Header + Scrollable Portal Workspace) */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100vh', overflowY: 'auto' }}>
          <PatientHeader
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={toggleSidebar}
          />
          <main style={{ flex: 1, padding: '1.75rem 2rem', backgroundColor: '#f8fafc' }}>
            <Outlet />
          </main>
        </div>
      </div>
    );
  }

  // Enterprise SaaS Full-Height Layout for Laboratory Diagnostics Workspace
  if (isLaboratory) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc' }}>
        {/* Navy Blue Full-Height Collapsible Sidebar */}
        <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />

        {/* Right Main Column (Laboratory Header + Scrollable Diagnostic Workspace) */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100vh', overflowY: 'auto' }}>
          <LaboratoryHeader
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={toggleSidebar}
          />
          <main style={{ flex: 1, padding: '1.75rem 2rem', backgroundColor: '#f8fafc' }}>
            <Outlet />
          </main>
        </div>
      </div>
    );
  }

  // Enterprise SaaS Full-Height Layout for Doctor Clinical Workspace
  if (isDoctor) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc' }}>
        {/* Navy Blue Full-Height Collapsible Sidebar */}
        <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />

        {/* Right Main Column (Doctor Header + Scrollable Clinical Workspace) */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100vh', overflowY: 'auto' }}>
          <DoctorHeader
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={toggleSidebar}
          />
          <main style={{ flex: 1, padding: '1.75rem 2rem', backgroundColor: '#f8fafc' }}>
            <Outlet />
          </main>
        </div>
      </div>
    );
  }

  // Enterprise SaaS Full-Height Layout for Receptionist & Hospital Operations
  if (isReceptionistOrAdmin) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc' }}>
        {/* Navy Blue Full-Height Collapsible Sidebar */}
        <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />

        {/* Right Main Column (Header + Scrollable Operational Workspace) */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100vh', overflowY: 'auto' }}>
          <ReceptionistHeader
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={toggleSidebar}
          />
          <main style={{ flex: 1, padding: '1.75rem 2rem', backgroundColor: '#f8fafc' }}>
            <Outlet />
          </main>
        </div>
      </div>
    );
  }

  // Standard Fallback Layout for Patient Portal & Other Roles
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#f8fafc' }}>
      <Navbar />
      <div style={{ display: 'flex', flex: 1 }}>
        <Sidebar collapsed={false} />
        <main style={{ flex: 1, padding: '2rem', backgroundColor: '#f8fafc', overflowY: 'auto' }}>
          <Outlet />
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default DashboardLayout;
