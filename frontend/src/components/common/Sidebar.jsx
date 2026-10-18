import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { USER_ROLES } from '../../utils/constants';

export const Sidebar = () => {
  const { role } = useAuth();

  const getNavItems = () => {
    switch (role) {
      case USER_ROLES.ADMIN:
        return [
          { label: 'Overview', path: '/admin/dashboard' },
          { label: 'Staff Management', path: '/admin/staff' },
          { label: 'Departments', path: '/admin/departments' },
          { label: 'Billing & Reports', path: '/admin/reports' },
        ];
      case USER_ROLES.DOCTOR:
        return [
          { label: 'Consultations', path: '/doctor/dashboard' },
          { label: 'My Patients', path: '/doctor/patients' },
          { label: 'Prescriptions', path: '/doctor/prescriptions' },
          { label: 'Schedule', path: '/doctor/schedule' },
        ];
      case USER_ROLES.LABORATORY:
        return [
          { label: 'Lab Dashboard', path: '/laboratory/dashboard' },
          { label: 'Sample Queue', path: '/laboratory/samples' },
          { label: 'Test Catalog', path: '/laboratory/tests' },
          { label: 'Upload Results', path: '/laboratory/results' },
        ];
      case USER_ROLES.PATIENT:
      default:
        return [
          { label: 'My Health Portal', path: '/patient/dashboard' },
          { label: 'Book Appointment', path: '/patient/appointments' },
          { label: 'Prescriptions', path: '/patient/prescriptions' },
          { label: 'Medical History', path: '/patient/records' },
        ];
    }
  };

  const navItems = getNavItems();

  return (
    <aside style={{
      width: '240px',
      backgroundColor: 'var(--bg-surface)',
      borderRight: '1px solid var(--border-color)',
      minHeight: 'calc(100vh - 68px)',
      padding: '1.5rem 1rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.5rem'
    }}>
      <div style={{ padding: '0 0.75rem 0.75rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
        Navigation
      </div>
      {navItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          style={({ isActive }) => ({
            display: 'block',
            padding: '0.625rem 0.875rem',
            borderRadius: 'var(--radius-md)',
            fontWeight: 600,
            fontSize: '0.9rem',
            color: isActive ? 'var(--primary-700)' : 'var(--text-secondary)',
            backgroundColor: isActive ? 'var(--primary-50)' : 'transparent',
            textDecoration: 'none',
            transition: 'var(--transition)'
          })}
        >
          {item.label}
        </NavLink>
      ))}
    </aside>
  );
};

export default Sidebar;
