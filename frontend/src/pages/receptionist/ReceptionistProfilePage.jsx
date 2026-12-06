import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES, USER_ROLES } from '../../utils/constants';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import { ShieldCheckIcon, LogoutIcon } from '../../components/common/Icons';

export const ReceptionistProfilePage = () => {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
      navigate(ROUTES.RECEPTIONIST_LOGIN, { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const fullName = profile
    ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || profile.email
    : user?.user_metadata?.first_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
      : user?.email || 'Receptionist Staff Member';

  const email = profile?.email || user?.email || 'Not set';
  const role = profile?.role || USER_ROLES.RECEPTIONIST;
  const isActive = profile?.isActive !== false;

  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div>
      <PageHeader
        title="Receptionist Profile"
        subtitle="Verified front desk credentials, station authorization, and operational security."
        actions={
          <Button variant="danger" size="sm" onClick={handleLogout} loading={loggingOut}>
            <LogoutIcon size={15} />
            Sign Out
          </Button>
        }
      />

      <div className="ms-grid-2">
        <Card title="Staff Identity">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.15rem', marginBottom: '1.35rem', flexWrap: 'wrap' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: 'var(--radius-full)',
                background: 'linear-gradient(135deg, var(--navy-900) 0%, var(--primary-600) 100%)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.35rem',
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              {initials || 'R'}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                {fullName}
              </h3>
              <p style={{ margin: '0.2rem 0 0.55rem', fontSize: '0.85rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                {email}
              </p>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span className="badge badge-receptionist">{role}</span>
                <StatusBadge status={isActive ? 'ACTIVE' : 'INACTIVE'} />
              </div>
            </div>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border-light)',
              paddingTop: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              fontSize: '0.88rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-muted)' }}>Registered Email</span>
              <strong style={{ color: 'var(--text-main)', wordBreak: 'break-all' }}>{email}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>System Workspace</span>
              <strong style={{ color: 'var(--text-main)' }}>Front Desk Operations</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-muted)' }}>Account Reference</span>
              <code style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {user?.id || profile?.id || 'Authenticated'}
              </code>
            </div>
          </div>
        </Card>

        <Card title="Operational Clearance">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div
              style={{
                padding: '0.95rem 1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: '#F0FDFA',
                border: '1px solid #CCFBF1',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--primary-800)', marginBottom: '0.25rem' }}>
                Patient Intake & OPD Administration
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Authorized to register walk-in patients, update demographic contact profiles, allocate consultation slots, coordinate billing receipts, and provision authorized clinical staff accounts.
              </p>
            </div>

            <div
              style={{
                padding: '0.95rem 1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-light)',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)', marginBottom: '0.25rem' }}>
                Clinical Confidentiality Boundary
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Doctor clinical consultation notes, issued prescriptions, and diagnostic laboratory interpretations remain protected under clinical role isolation.
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: '#ECFDF5',
                border: '1px solid #A7F3D0',
                color: '#065F46',
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              <ShieldCheckIcon size={18} />
              Session verified via Supabase Role-Based Access Control
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ReceptionistProfilePage;
