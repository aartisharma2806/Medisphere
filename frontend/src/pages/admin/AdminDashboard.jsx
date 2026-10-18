import React from 'react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';

export const AdminDashboard = () => {
  const { user } = useAuth();

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem' }}>Hospital Administration Portal</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Welcome back, {user?.user_metadata?.first_name || 'Admin'}. Manage hospital operations, staff, and departments.
          </p>
        </div>
        <span className="badge badge-admin">Administrator / Receptionist</span>
      </div>

      {/* KPI Cards */}
      <div className="dashboard-grid">
        <Card className="stat-card">
          <span className="stat-label">Total Registered Patients</span>
          <span className="stat-value">1,248</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--success)' }}>+14 this week</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Active Doctors on Duty</span>
          <span className="stat-value">32</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--info)' }}>Across 8 departments</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Today's Scheduled Appointments</span>
          <span className="stat-value">86</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--warning)' }}>12 pending check-in</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Open Laboratory Orders</span>
          <span className="stat-value">24</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Processing samples</span>
        </Card>
      </div>

      {/* Quick Action Placeholders */}
      <div style={{ marginTop: '2.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Administrative Quick Actions</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          <Button variant="primary">Register Walk-in Patient (Phase 3)</Button>
          <Button variant="secondary">Manage Departments (Phase 3)</Button>
          <Button variant="outline">Generate Operations Report (Phase 6)</Button>
        </div>
      </div>

      {/* Architecture Notice */}
      <div style={{ marginTop: '2rem' }}>
        <Card title="Architecture Status: Phase 1 Scaffolding">
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            This dashboard layout is prepared for role-based authorization. In subsequent phases,
            these stat blocks and tables will bind to Spring Boot REST endpoints
            (<code>/api/admin/*</code>) with Supabase JWT bearer token authentication.
          </p>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
