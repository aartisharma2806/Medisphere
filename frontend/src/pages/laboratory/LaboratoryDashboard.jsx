import React from 'react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';

export const LaboratoryDashboard = () => {
  const { user } = useAuth();

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem' }}>Diagnostic Laboratory Workspace</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Welcome, {user?.user_metadata?.first_name || 'Technician'}. Process incoming test orders, log specimens, and submit reports.
          </p>
        </div>
        <span className="badge badge-laboratory">Laboratory Staff</span>
      </div>

      {/* KPI Cards */}
      <div className="dashboard-grid">
        <Card className="stat-card">
          <span className="stat-label">Pending Specimen Intake</span>
          <span className="stat-value">12</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--warning)' }}>Awaiting check-in</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Tests Under Analysis</span>
          <span className="stat-value">9</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--info)' }}>Hematology & Biochemistry</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Completed Today</span>
          <span className="stat-value">28</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--success)' }}>Uploaded to doctor portal</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Critical Abnormal Flags</span>
          <span className="stat-value">2</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--danger)' }}>Requires physician alert</span>
        </Card>
      </div>

      {/* Lab Actions */}
      <div style={{ marginTop: '2.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Laboratory Actions</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          <Button variant="primary">Log Specimen Intake (Phase 5)</Button>
          <Button variant="secondary">Enter Test Results (Phase 5)</Button>
          <Button variant="outline">Manage Test Catalog (Phase 5)</Button>
        </div>
      </div>

      {/* Architecture Notice */}
      <div style={{ marginTop: '2rem' }}>
        <Card title="Architecture Status: Phase 1 Scaffolding">
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            Protected under <code>ROLE_LAB_STAFF</code>. Backed by <code>LaboratoryController.java</code>,
            this workspace tracks diagnostic orders, normal/abnormal ranges, and specimen timestamps.
          </p>
        </Card>
      </div>
    </div>
  );
};

export default LaboratoryDashboard;
