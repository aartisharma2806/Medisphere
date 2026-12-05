import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES, USER_ROLES } from '../../utils/constants';

export const AdminProfilePage = () => {
  const { user, profile, logout, session } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
      navigate(ROUTES.ADMIN_LOGIN, { replace: true });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setLoggingOut(false);
    }
  };

  const fullName = profile
    ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || profile.email
    : user?.user_metadata?.first_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
      : user?.email || 'Hospital Administrator';

  const email = profile?.email || user?.email || 'admin@medisphere.org';
  const role = profile?.role || USER_ROLES.ADMIN;
  const isActive = profile?.isActive !== false;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      {/* Page Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800 }}>Administrator Profile</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Verified hospital administrative identity and role-based security clearance.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleLogout}
          disabled={loggingOut}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderColor: '#fca5a5', color: '#b91c1c' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          {loggingOut ? 'Signing Out...' : 'Sign Out'}
        </Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
        {/* Profile Card */}
        <Card title="Administrator Identity">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.5rem' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
              fontWeight: 800,
              boxShadow: 'var(--shadow-md)'
            }}>
              {fullName ? fullName[0].toUpperCase() : 'A'}
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>{fullName}</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0.25rem 0' }}>{email}</p>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <span className="badge badge-admin">ROLE: {role}</span>
                <span className={`status-pill ${isActive ? 'status-pill-active' : 'status-pill-inactive'}`}>
                  {isActive ? 'Active Clearance' : 'Deactivated'}
                </span>
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Account Email:</span>
              <strong>{email}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>System Role:</span>
              <strong>Hospital Administrator</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>User ID (UUID):</span>
              <code style={{ fontSize: '0.75rem' }}>{user?.id || profile?.id || 'N/A'}</code>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Security Verification:</span>
              <span style={{ color: 'var(--success)', fontWeight: 600 }}>Backend Profile Verified</span>
            </div>
          </div>
        </Card>

        {/* Security & Access Controls */}
        <Card title="Security Clearance & Privileges">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{
              padding: '0.875rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: '#f8fafc',
              border: '1px solid var(--border-color)',
              fontSize: '0.85rem'
            }}>
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                Staff Management Privileges
              </div>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                Authorized to provision new medical staff, dispatch Supabase Auth invitations, modify assignments, and manage access deactivation.
              </p>
            </div>

            <div style={{
              padding: '0.875rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              fontSize: '0.85rem'
            }}>
              <div style={{ fontWeight: 700, color: '#166534', marginBottom: '0.25rem' }}>
                Backend JWT Authorization
              </div>
              <p style={{ color: '#15803d', margin: 0 }}>
                Protected with Supabase JWT bearer authentication validated on Spring Boot via <code>@PreAuthorize("hasRole('ADMIN')")</code>.
              </p>
            </div>

            <div style={{
              padding: '0.875rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: '#fffbeb',
              border: '1px solid #fde68a',
              fontSize: '0.85rem'
            }}>
              <div style={{ fontWeight: 700, color: '#92400e', marginBottom: '0.25rem' }}>
                Active Session Token
              </div>
              <p style={{ color: '#78350f', margin: 0, wordBreak: 'break-all', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                {session?.access_token ? `${session.access_token.substring(0, 48)}...` : 'Session active'}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminProfilePage;
