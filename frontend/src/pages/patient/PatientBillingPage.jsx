import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import patientService from '../../services/patientService';
import { formatDate, formatTime } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { CalendarIcon, CreditCardIcon, RefreshIcon } from '../../components/common/Icons';

export const PatientBillingPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadBillingVisits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await patientService.getAppointments();
      setAppointments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load consultation billing overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBillingVisits();
  }, [loadBillingVisits]);

  const activeVisits = appointments.filter((a) => String(a.status || '').toUpperCase() !== 'CANCELLED');
  const completedVisits = appointments.filter((a) => String(a.status || '').toUpperCase() === 'COMPLETED');

  return (
    <div>
      <PageHeader
        eyebrow="Front-Desk Billing Coordination"
        title="Billing & Consultation Visits"
        subtitle="Review consultations eligible for front-desk settlement and print invoices collected at reception."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={loadBillingVisits}>
              <RefreshIcon size={15} />
              Refresh
            </Button>
            <Link to="/patient/appointments" className="btn btn-primary btn-sm">
              My Appointments →
            </Link>
          </>
        }
      />

      {loading ? (
        <LoadingSpinner message="Loading consultation billing summary..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadBillingVisits} />
      ) : (
        <>
          <div className="ms-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))' }}>
            <StatCard label="Billable / Active Visits" value={activeVisits.length} sublabel="Non-cancelled appointments" tone="navy" icon={<CalendarIcon />} />
            <StatCard label="Completed Consultations" value={completedVisits.length} sublabel="Settled or cleared visits" tone="success" icon={<CreditCardIcon />} />
          </div>

          <div className="alert alert-info" role="note" style={{ marginBottom: '1.35rem' }}>
            <div className="alert-content">
              <span>
                <strong>Hospital Settlement Policy:</strong> Consultation charges are finalized and receipted directly at the MediSphere Hospital Reception Desk (Cash, Card, UPI, or Insurance).
              </span>
            </div>
          </div>

          <Card title="Consultation Visit Billing Ledger" subtitle="Track your scheduled and completed hospital visits for reception billing">
            {appointments.length === 0 ? (
              <EmptyState
                icon={<CreditCardIcon size={22} />}
                title="No billing visits on file"
                description="Once you book a consultation, it will appear here with its reception settlement reference."
                action={
                  <Link to="/patient/book-appointment" className="btn btn-primary btn-sm">
                    Book Consultation
                  </Link>
                }
              />
            ) : (
              <div className="table-responsive" style={{ border: 'none', boxShadow: 'none' }}>
                <table className="saas-table">
                  <thead>
                    <tr>
                      <th>Visit Ref #</th>
                      <th>Physician</th>
                      <th>Scheduled Date</th>
                      <th>Reason</th>
                      <th>Visit Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appt) => (
                      <tr key={appt.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--navy-900)' }}>
                          #{appt.appointmentNumber}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{appt.doctorName || 'Doctor'}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--primary-700)' }}>{appt.doctorSpecialization}</div>
                        </td>
                        <td>
                          <div>{formatDate(appt.scheduledStartTime)}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{formatTime(appt.scheduledStartTime)}</div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{appt.reasonForVisit || 'Outpatient Consultation'}</td>
                        <td>
                          <StatusBadge status={appt.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
};

export default PatientBillingPage;
