import React from 'react';
import { Link } from 'react-router-dom';
import Card from '../components/common/Card';
import { useAuth } from '../hooks/useAuth';
import { ROUTES, USER_ROLES } from '../utils/constants';

export const HomePage = () => {
  const { isAuthenticated, role } = useAuth();

  const roleCards = [
    {
      title: 'Administrator & Reception',
      role: 'ADMIN',
      badgeClass: 'badge-admin',
      desc: 'Centralized patient intake, doctor roster schedules, bed allocations, and hospital-wide billing oversight.',
      path: ROUTES.ADMIN_DASHBOARD,
    },
    {
      title: 'Doctor & Specialist',
      role: 'DOCTOR',
      badgeClass: 'badge-doctor',
      desc: 'Review consultation queues, access patient medical histories, and issue digital prescriptions seamlessly.',
      path: ROUTES.DOCTOR_DASHBOARD,
    },
    {
      title: 'Patient Portal',
      role: 'PATIENT',
      badgeClass: 'badge-patient',
      desc: 'Book specialist appointments, review diagnoses, download laboratory reports, and access treatment plans.',
      path: ROUTES.PATIENT_DASHBOARD,
    },
    {
      title: 'Laboratory Diagnostic Staff',
      role: 'LAB_STAFF',
      badgeClass: 'badge-laboratory',
      desc: 'Log specimen collections, perform diagnostic evaluations, flag critical ranges, and publish verified test results.',
      path: ROUTES.LAB_DASHBOARD,
    },
  ];

  return (
    <div className="container">
      {/* Hero Section */}
      <section style={{
        textAlign: 'center',
        padding: '3rem 1rem 4rem',
        maxWidth: '800px',
        margin: '0 auto'
      }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.35rem 0.85rem',
          borderRadius: '9999px',
          backgroundColor: 'var(--primary-100)',
          color: 'var(--primary-700)',
          fontSize: '0.85rem',
          fontWeight: 700,
          marginBottom: '1.25rem'
        }}>
          <span>Phase 1 Architecture Active</span>
        </div>
        <h1 style={{ fontSize: '2.75rem', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.15 }}>
          Modern, Unified Healthcare Operations with <span style={{ color: 'var(--primary-600)' }}>MediSphere</span>
        </h1>
        <p style={{
          fontSize: '1.15rem',
          color: 'var(--text-secondary)',
          marginTop: '1.25rem',
          lineHeight: 1.6
        }}>
          An enterprise-grade, role-based hospital management system connecting administrators, physicians,
          diagnostic laboratories, and patients on a secure full-stack platform.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '2rem' }}>
          {isAuthenticated ? (
            <Link
              to={
                role === USER_ROLES.ADMIN
                  ? ROUTES.ADMIN_DASHBOARD
                  : role === USER_ROLES.DOCTOR
                  ? ROUTES.DOCTOR_DASHBOARD
                  : role === USER_ROLES.LABORATORY
                  ? ROUTES.LAB_DASHBOARD
                  : ROUTES.PATIENT_DASHBOARD
              }
              className="btn btn-primary"
              style={{ padding: '0.75rem 1.5rem', fontSize: '1rem' }}
            >
              Access Your Dashboard
            </Link>
          ) : (
            <>
              <Link to={ROUTES.LOGIN} className="btn btn-primary" style={{ padding: '0.75rem 1.5rem', fontSize: '1rem' }}>
                Sign In to Portal
              </Link>
              <Link to={ROUTES.REGISTER} className="btn btn-outline" style={{ padding: '0.75rem 1.5rem', fontSize: '1rem' }}>
                Create an Account
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Role Pillars Section */}
      <section style={{ marginTop: '1rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <h2 style={{ fontSize: '1.75rem' }}>Role-Based Architectural Portals</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            Each stakeholder in MediSphere accesses a dedicated workspace tailored to clinical workflows.
          </p>
        </div>

        <div className="dashboard-grid">
          {roleCards.map((card) => (
            <Card key={card.role} className="stat-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span className={`badge ${card.badgeClass}`}>{card.role}</span>
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{card.title}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5, flex: 1 }}>
                {card.desc}
              </p>
              <div style={{ marginTop: '1rem' }}>
                <Link to={card.path} className="btn btn-secondary" style={{ width: '100%', fontSize: '0.85rem' }}>
                  Explore Workspace
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
};

export default HomePage;
