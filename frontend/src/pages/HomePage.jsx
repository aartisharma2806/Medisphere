import React from 'react';
import { Link } from 'react-router-dom';
import Card from '../components/common/Card';
import { useAuth } from '../hooks/useAuth';
import { ROUTES, USER_ROLES } from '../utils/constants';
import { getDemoCredential } from '../config/demoCredentials';
import { DemoCredentialSummary } from '../components/forms/DemoCredentialsBox';

export const HomePage = () => {
  const { isAuthenticated, role } = useAuth();

  const roleCards = [
    {
      title: 'Reception & Staff Administration',
      role: 'RECEPTIONIST',
      badgeClass: 'badge-receptionist',
      desc: 'Central staff provisioning, automated invitations, patient intake, doctor appointments, bed admissions, and OPD tokens.',
      dashboardPath: ROUTES.RECEPTIONIST_DASHBOARD,
      loginPath: ROUTES.RECEPTIONIST_LOGIN,
      actionText: 'Receptionist Login',
    },
    {
      title: 'Doctor & Specialist',
      role: 'DOCTOR',
      badgeClass: 'badge-doctor',
      desc: 'Review consultation queues, access patient medical histories, and issue digital prescriptions seamlessly.',
      dashboardPath: ROUTES.DOCTOR_DASHBOARD,
      loginPath: ROUTES.DOCTOR_LOGIN,
      actionText: 'Doctor Login',
    },
    {
      title: 'Laboratory Diagnostic Staff',
      role: 'LAB_STAFF',
      badgeClass: 'badge-laboratory',
      desc: 'Log specimen collections, perform diagnostic evaluations, flag critical ranges, and publish verified test results.',
      dashboardPath: ROUTES.LAB_DASHBOARD,
      loginPath: ROUTES.LAB_LOGIN,
      actionText: 'Laboratory Staff Login',
    },
    {
      title: 'Patient Health Portal',
      role: 'PATIENT',
      badgeClass: 'badge-patient',
      desc: 'Book specialist appointments, review diagnoses, download laboratory reports, and access care plans.',
      dashboardPath: ROUTES.PATIENT_DASHBOARD,
      loginPath: ROUTES.PATIENT_LOGIN,
      actionText: 'Patient Login',
    },
  ];

  return (
    <div className="container">
      {/* Hero Section */}
      <section style={{
        textAlign: 'center',
        padding: '3rem 1rem 4rem',
        maxWidth: '850px',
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
          <span></span>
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
          receptionists, diagnostic laboratories, and patients on a secure full-stack platform.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '2rem', flexWrap: 'wrap' }}>
          {isAuthenticated ? (
            <Link
              to={
                role === USER_ROLES.ADMIN || role === USER_ROLES.RECEPTIONIST
                  ? ROUTES.RECEPTIONIST_DASHBOARD
                  : role === USER_ROLES.DOCTOR
                    ? ROUTES.DOCTOR_DASHBOARD
                    : role === USER_ROLES.LABORATORY || role === USER_ROLES.LABORATORY_STAFF
                      ? ROUTES.LAB_DASHBOARD
                      : ROUTES.PATIENT_DASHBOARD
              }
              className="btn btn-primary"
              style={{ padding: '0.75rem 1.5rem', fontSize: '1rem' }}
            >
              Access Your Workspace
            </Link>
          ) : (
            <>
              <Link to={ROUTES.PATIENT_LOGIN} className="btn btn-primary" style={{ padding: '0.75rem 1.25rem', fontSize: '0.95rem' }}>
                Patient Login
              </Link>
              <Link to={ROUTES.STAFF_LOGIN} className="btn btn-outline" style={{ padding: '0.75rem 1.25rem', fontSize: '0.95rem' }}>
                Staff Login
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
            Each stakeholder in MediSphere accesses an isolated, role-verified workspace tailored to specific clinical workflows.
          </p>
        </div>

        <div className="dashboard-grid">
          {roleCards.map((card) => {
            const demo = !isAuthenticated ? getDemoCredential(card.role) : null;
            return (
            <Card key={card.role} className="stat-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span className={`badge ${card.badgeClass}`}>{card.role}</span>
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{card.title}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5, flex: 1 }}>
                {card.desc}
              </p>
              <DemoCredentialSummary demo={demo} />
              <div style={{ marginTop: '1rem' }}>
                <Link
                  to={isAuthenticated ? card.dashboardPath : card.loginPath}
                  className="btn btn-secondary"
                  style={{ width: '100%', fontSize: '0.85rem', fontWeight: 600 }}
                >
                  {isAuthenticated ? 'Open Dashboard →' : `${card.actionText} →`}
                </Link>
              </div>
            </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default HomePage;
