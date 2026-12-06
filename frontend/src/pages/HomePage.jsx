import React from 'react';
import { Link } from 'react-router-dom';
import Card from '../components/common/Card';
import { useAuth } from '../hooks/useAuth';
import { ROUTES, USER_ROLES } from '../utils/constants';
import { getDemoCredential } from '../config/demoCredentials';
import { DemoCredentialSummary } from '../components/forms/DemoCredentialsBox';
import { ShieldCheckIcon } from '../components/common/Icons';

export const HomePage = () => {
  const { isAuthenticated, role } = useAuth();

  const roleCards = [
    {
      title: 'Reception & Front-Desk Operations',
      role: 'RECEPTIONIST',
      badgeLabel: 'Receptionist',
      badgeClass: 'badge-receptionist',
      desc: 'Staff provisioning, patient intake registration, appointment allocation, queue triage, and billing coordination.',
      dashboardPath: ROUTES.RECEPTIONIST_DASHBOARD,
      loginPath: ROUTES.RECEPTIONIST_LOGIN,
      actionText: 'Receptionist Login',
    },
    {
      title: 'Doctor Clinical Workspace',
      role: 'DOCTOR',
      badgeLabel: 'Doctor',
      badgeClass: 'badge-doctor',
      desc: 'Review daily consultation queues, inspect patient clinical records, record findings, and issue digital prescriptions.',
      dashboardPath: ROUTES.DOCTOR_DASHBOARD,
      loginPath: ROUTES.DOCTOR_LOGIN,
      actionText: 'Doctor Login',
    },
    {
      title: 'Diagnostic Laboratory Suite',
      role: 'LABORATORY_STAFF',
      badgeLabel: 'Laboratory Staff',
      badgeClass: 'badge-laboratory',
      desc: 'Manage diagnostic orders, log specimen intake, run bench analysis, flag abnormal ranges, and finalize reports.',
      dashboardPath: ROUTES.LAB_DASHBOARD,
      loginPath: ROUTES.LAB_LOGIN,
      actionText: 'Laboratory Staff Login',
    },
    {
      title: 'Patient Health Portal',
      role: 'PATIENT',
      badgeLabel: 'Patient',
      badgeClass: 'badge-patient',
      desc: 'Book specialist consultations, browse doctor availability, view medical records, and print active prescriptions.',
      dashboardPath: ROUTES.PATIENT_DASHBOARD,
      loginPath: ROUTES.PATIENT_LOGIN,
      actionText: 'Patient Login',
    },
  ];

  const resolveUserDashboard = () => {
    if (role === USER_ROLES.ADMIN || role === USER_ROLES.RECEPTIONIST) {
      return ROUTES.RECEPTIONIST_DASHBOARD;
    }
    if (role === USER_ROLES.DOCTOR) return ROUTES.DOCTOR_DASHBOARD;
    if (role === USER_ROLES.LABORATORY || role === USER_ROLES.LABORATORY_STAFF) {
      return ROUTES.LAB_DASHBOARD;
    }
    return ROUTES.PATIENT_DASHBOARD;
  };

  return (
    <div className="container">
      {/* Hero Section */}
      <section
        style={{
          textAlign: 'center',
          padding: '2.75rem 0.5rem 3.25rem',
          maxWidth: '820px',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.35rem 0.9rem',
            borderRadius: '9999px',
            backgroundColor: 'var(--primary-50)',
            border: '1px solid var(--primary-200)',
            color: 'var(--primary-700)',
            fontSize: '0.82rem',
            fontWeight: 700,
            marginBottom: '1.25rem',
          }}
        >
          <ShieldCheckIcon size={15} />
          <span>Role-Verified Healthcare Platform</span>
        </div>

        <h1
          style={{
            fontSize: 'clamp(2rem, 4.2vw, 3rem)',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            lineHeight: 1.14,
            color: 'var(--navy-900)',
          }}
        >
          Unified Hospital Operations & Care Coordination on{' '}
          <span style={{ color: 'var(--primary-600)' }}>MediSphere</span>
        </h1>

        <p
          style={{
            fontSize: 'clamp(1rem, 1.5vw, 1.125rem)',
            color: 'var(--text-secondary)',
            marginTop: '1.15rem',
            lineHeight: 1.65,
          }}
        >
          Dedicated clinical, laboratory, front-desk, and patient portals backed by verified JWT role isolation and synchronized hospital workflows.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.85rem', marginTop: '1.85rem', flexWrap: 'wrap' }}>
          {isAuthenticated ? (
            <Link to={resolveUserDashboard()} className="btn btn-primary btn-lg">
              Access Your Workspace →
            </Link>
          ) : (
            <>
              <Link to={ROUTES.PATIENT_LOGIN} className="btn btn-primary btn-lg">
                Patient Portal Login
              </Link>
              <Link to={ROUTES.STAFF_LOGIN} className="btn btn-outline btn-lg">
                Hospital Staff Login
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Role Pillars Section */}
      <section style={{ marginTop: '0.5rem', marginBottom: '2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.65rem', color: 'var(--navy-900)' }}>Role-Based Workspaces</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.45rem', maxWidth: '640px', marginInline: 'auto' }}>
            Select a portal below to sign in directly or preview dedicated demo credentials for each hospital role.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {roleCards.map((card) => {
            const demo = !isAuthenticated ? getDemoCredential(card.role) : null;
            return (
              <Card key={card.role} interactive className="stat-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ marginBottom: '0.75rem' }}>
                    <span className={`badge ${card.badgeClass}`}>{card.badgeLabel}</span>
                  </div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy-900)', marginBottom: '0.45rem' }}>
                    {card.title}
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.55 }}>
                    {card.desc}
                  </p>
                </div>

                <div>
                  <DemoCredentialSummary demo={demo} />
                  <Link
                    to={isAuthenticated ? card.dashboardPath : card.loginPath}
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%', marginTop: '0.35rem' }}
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
