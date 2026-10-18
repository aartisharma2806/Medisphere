import React from 'react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';

export const DoctorDashboard = () => {
  const { user } = useAuth();

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem' }}>Doctor Clinical Workspace</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Welcome, Dr. {user?.user_metadata?.last_name || 'Physician'}. Review appointments, diagnoses, and prescriptions.
          </p>
        </div>
        <span className="badge badge-doctor">Doctor / Physician</span>
      </div>

      {/* KPI Cards */}
      <div className="dashboard-grid">
        <Card className="stat-card">
          <span className="stat-label">Appointments Today</span>
          <span className="stat-value">8</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--primary-600)' }}>Next: 10:30 AM</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Assigned Patients</span>
          <span className="stat-value">64</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--info)' }}>Active care plans</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Pending Prescriptions</span>
          <span className="stat-value">3</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--warning)' }}>Require doctor sign-off</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Lab Reports Ready</span>
          <span className="stat-value">5</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--success)' }}>New results available</span>
        </Card>
      </div>

      {/* Clinical Actions */}
      <div style={{ marginTop: '2.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Clinical Actions</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          <Button variant="primary">Start Next Consultation (Phase 4)</Button>
          <Button variant="secondary">Create Digital Prescription (Phase 4)</Button>
          <Button variant="outline">Order Laboratory Test (Phase 5)</Button>
        </div>
      </div>

      {/* Architecture Notice */}
      <div style={{ marginTop: '2rem' }}>
        <Card title="Architecture Status: Phase 1 Scaffolding">
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            Protected under <code>ROLE_DOCTOR</code>. The Spring Boot backend controller
            (<code>DoctorController.java</code>) will provide secure patient queues, medical history lookups,
            and prescription writes for verified practitioners.
          </p>
        </Card>
      </div>
    </div>
  );
};

export default DoctorDashboard;
