import React from 'react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';

export const PatientDashboard = () => {
  const { user } = useAuth();

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem' }}>Patient Health Portal</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Welcome, {user?.user_metadata?.first_name || 'Patient'}. Access your consultations, prescriptions, and test results.
          </p>
        </div>
        <span className="badge badge-patient">Patient Portal</span>
      </div>

      {/* KPI Cards */}
      <div className="dashboard-grid">
        <Card className="stat-card">
          <span className="stat-label">Upcoming Appointments</span>
          <span className="stat-value">1</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--primary-600)' }}>Cardiology — Tomorrow</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Active Prescriptions</span>
          <span className="stat-value">2</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--info)' }}>Refill available</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Completed Lab Results</span>
          <span className="stat-value">3</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--success)' }}>All files verified</span>
        </Card>

        <Card className="stat-card">
          <span className="stat-label">Outstanding Invoices</span>
          <span className="stat-value">$0.00</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--success)' }}>Account in good standing</span>
        </Card>
      </div>

      {/* Patient Actions */}
      <div style={{ marginTop: '2.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Health Services</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          <Button variant="primary">Book New Appointment (Phase 4)</Button>
          <Button variant="secondary">View My Prescriptions (Phase 4)</Button>
          <Button variant="outline">Download Lab Reports (Phase 5)</Button>
        </div>
      </div>

      {/* Architecture Notice */}
      <div style={{ marginTop: '2rem' }}>
        <Card title="Architecture Status: Phase 1 Scaffolding">
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            Protected under <code>ROLE_PATIENT</code>. In Phase 4 & 5, this dashboard will fetch personal records
            from Spring Boot (<code>PatientController.java</code>) matching the patient's authenticated UUID.
          </p>
        </Card>
      </div>
    </div>
  );
};

export default PatientDashboard;
