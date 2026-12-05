import React, { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';
import { getDemoCredential } from '../../config/demoCredentials';
import { DemoCredentialSummary } from '../../components/forms/DemoCredentialsBox';

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check if a specific workspace query param was provided (e.g. /login?workspace=doctor)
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
      badgeColor: '#e0f2fe',
      badgeTextColor: '#0369a1',
      desc: 'Access your health records, lab reports, appointments, and care plans. Sign in with Google or Patient Email.',
      authNote: 'Google OAuth & Email Login',
      demo: getDemoCredential('PATIENT'),
      path: ROUTES.PATIENT_LOGIN,
      btnLabel: 'Patient Login →',
      btnVariant: 'btn-primary',
    },
    {
      title: 'Doctor Workspace',
      badge: 'Physicians & Specialists',
      badgeColor: '#e0e7ff',
      badgeTextColor: '#3730a3',
      desc: 'Clinical queues, patient history review, electronic health records, and digital prescriptions.',
      authNote: 'Staff ID & Password (No Google Sign-In)',
      demo: getDemoCredential('DOCTOR'),
      path: ROUTES.DOCTOR_LOGIN,
      btnLabel: 'Doctor Login →',
      btnVariant: 'btn-secondary',
    },
    {
      title: 'Receptionist Workspace',
      badge: 'Front Desk & OPD',
      badgeColor: '#dcfce7',
      badgeTextColor: '#166534',
      desc: 'Patient intake, queue management, appointment scheduling, and OPD token generation.',
      authNote: 'Staff ID & Password (No Google Sign-In)',
      demo: getDemoCredential('RECEPTIONIST'),
      path: ROUTES.RECEPTIONIST_LOGIN,
      btnLabel: 'Receptionist Login →',
      btnVariant: 'btn-secondary',
    },
    {
      title: 'Laboratory Staff Workspace',
      badge: 'Pathology & Diagnostic',
      badgeColor: '#fef3c7',
      badgeTextColor: '#92400e',
      desc: 'Specimen intake, laboratory investigations, critical range alerts, and diagnostic reporting.',
      authNote: 'Staff ID & Password (No Google Sign-In)',
      demo: getDemoCredential('LABORATORY_STAFF'),
      path: ROUTES.LAB_LOGIN,
      btnLabel: 'Laboratory Staff Login →',
      btnVariant: 'btn-secondary',
    },
  ];

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '1rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.25rem 0.75rem',
          borderRadius: '9999px',
          backgroundColor: 'var(--primary-100)',
          color: 'var(--primary-700)',
          fontSize: '0.8rem',
          fontWeight: 700,
          marginBottom: '0.75rem'
        }}>
          <span>Role-Based Authentication Portals</span>
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
          Select Your MediSphere Workspace
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginTop: '0.5rem', maxWidth: '600px', marginInline: 'auto' }}>
          Each stakeholder accesses an isolated, role-verified workspace tailored to specific clinical workflows.
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '1.25rem',
      }}>
        {workspaces.map((ws) => (
          <div
            key={ws.title}
            className="card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '1.5rem',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '0.2rem 0.6rem',
                  borderRadius: '9999px',
                  backgroundColor: ws.badgeColor,
                  color: ws.badgeTextColor,
                }}>
                  {ws.badge}
                </span>
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '0 0 0.5rem 0', color: 'var(--text-main)' }}>
                {ws.title}
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.5, margin: '0 0 1rem 0' }}>
                {ws.desc}
              </p>
            </div>

            <div>
              <DemoCredentialSummary demo={ws.demo} />
              <div style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                marginBottom: '1rem',
                paddingTop: '0.5rem',
                borderTop: '1px dashed var(--border-color)'
              }}>
                🔑 {ws.authNote}
              </div>
              <Link
                to={ws.path}
                className={`btn ${ws.btnVariant}`}
                style={{ width: '100%', textAlign: 'center', fontWeight: 600, fontSize: '0.9rem' }}
              >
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
