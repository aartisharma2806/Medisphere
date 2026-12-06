import React, { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';
import { getDemoCredential } from '../../config/demoCredentials';
import { DemoCredentialSummary } from '../../components/forms/DemoCredentialsBox';

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const workspace = searchParams.get('workspace')?.toLowerCase();

    if (workspace === 'doctor') {
      navigate(ROUTES.DOCTOR_LOGIN, { replace: true });
    } else if (workspace === 'receptionist') {
      navigate(ROUTES.RECEPTIONIST_LOGIN, { replace: true });
    } else if (workspace === 'laboratory' || workspace === 'lab') {
      navigate(ROUTES.LAB_LOGIN, { replace: true });
    } else if (workspace === 'patient') {
      navigate(ROUTES.PATIENT_LOGIN, { replace: true });
    }
  }, [location.search, navigate]);

  const workspaces = [
    {
      title: 'Patient Workspace',
      badge: 'Patient Portal',
      badgeClass: 'badge-patient',
      desc: 'Access appointments, care summaries, active prescriptions, and doctor directory via Google or email sign-in.',
      authNote: 'Google OAuth & Email Login',
      demo: getDemoCredential('PATIENT'),
      path: ROUTES.PATIENT_LOGIN,
      btnLabel: 'Patient Login →',
      btnVariant: 'btn-primary',
    },
    {
      title: 'Doctor Workspace',
      badge: 'Physicians & Specialists',
      badgeClass: 'badge-doctor',
      desc: 'Manage daily consultation queues, inspect clinical histories, record visits, and issue digital prescriptions.',
      authNote: 'Staff ID & Password (No Google Sign-In)',
      demo: getDemoCredential('DOCTOR'),
      path: ROUTES.DOCTOR_LOGIN,
      btnLabel: 'Doctor Login →',
      btnVariant: 'btn-secondary',
    },
    {
      title: 'Receptionist Workspace',
      badge: 'Front Desk & Operations',
      badgeClass: 'badge-receptionist',
      desc: 'Handle patient registration, OPD queue coordination, billing receipts, doctor scheduling, and staff onboarding.',
      authNote: 'Staff ID & Password (No Google Sign-In)',
      demo: getDemoCredential('RECEPTIONIST'),
      path: ROUTES.RECEPTIONIST_LOGIN,
      btnLabel: 'Receptionist Login →',
      btnVariant: 'btn-secondary',
    },
    {
      title: 'Laboratory Staff Workspace',
      badge: 'Diagnostics & Pathology',
      badgeClass: 'badge-laboratory',
      desc: 'Track test orders, specimen intake, bench analysis progress, critical findings, and finalized reports.',
      authNote: 'Staff ID & Password (No Google Sign-In)',
      demo: getDemoCredential('LABORATORY_STAFF'),
      path: ROUTES.LAB_LOGIN,
      btnLabel: 'Laboratory Staff Login →',
      btnVariant: 'btn-secondary',
    },
  ];

  return (
    <div style={{ width: '100%' }}>
      <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
        <span className="badge badge-receptionist" style={{ marginBottom: '0.65rem' }}>
          Role-Based Authentication Portals
        </span>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, color: 'var(--navy-900)' }}>
          Select Your MediSphere Workspace
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '0.45rem', maxWidth: '580px', marginInline: 'auto' }}>
          Each stakeholder signs into an isolated, role-verified workspace tailored to their clinical or operational role.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1.15rem',
        }}
      >
        {workspaces.map((ws) => (
          <div
            key={ws.title}
            className="card card-interactive"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ marginBottom: '0.7rem' }}>
                <span className={`badge ${ws.badgeClass}`}>{ws.badge}</span>
              </div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: '0 0 0.45rem 0', color: 'var(--navy-900)' }}>
                {ws.title}
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', lineHeight: 1.55, margin: 0 }}>
                {ws.desc}
              </p>
            </div>

            <div>
              <DemoCredentialSummary demo={ws.demo} />
              <div
                style={{
                  fontSize: '0.78rem',
                  color: 'var(--text-muted)',
                  marginBottom: '0.85rem',
                  paddingTop: '0.5rem',
                  borderTop: '1px dashed var(--border-color)',
                }}
              >
                {ws.authNote}
              </div>
              <Link to={ws.path} className={`btn ${ws.btnVariant}`} style={{ width: '100%' }}>
                {ws.btnLabel}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LoginPage;
