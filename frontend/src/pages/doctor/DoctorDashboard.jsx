import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import doctorService from '../../services/doctorService';
import { formatDate, formatTime } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import DashboardSkeleton from '../../components/common/SkeletonLoader';
import ToastBanner from '../../components/common/ToastBanner';
import { HorizontalBreakdownChart } from '../../components/common/DataChart';
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  DocumentIcon,
  FlaskIcon,
  PillIcon,
  PlusIcon,
  RefreshIcon,
  UsersIcon,
} from '../../components/common/Icons';

export const DoctorDashboard = () => {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [banner, setBanner] = useState(null);

  // Active consultation modal
  const [activeConsultationAppt, setActiveConsultationAppt] = useState(null);
  const [consultationForm, setConsultationForm] = useState({
    chiefComplaint: '',
    symptoms: '',
    diagnosis: '',
    clinicalNotes: '',
    treatmentPlan: '',
    followUpInstructions: '',
    status: 'COMPLETED',
  });
  const [consultModalError, setConsultModalError] = useState('');
  const [savingConsultation, setSavingConsultation] = useState(false);

  // Quick Prescription modal
  const [quickRxAppt, setQuickRxAppt] = useState(null);
  const [rxForm, setRxForm] = useState({
    medicationName: '',
    dosage: '',
    frequency: 'Twice daily after meals',
    duration: '5 days',
    instructions: 'Take with full glass of water.',
  });
  const [rxModalError, setRxModalError] = useState('');
  const [savingRx, setSavingRx] = useState(false);

  // Selected appointment details modal
  const [selectedAppt, setSelectedAppt] = useState(null);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await doctorService.getDashboardOverview();
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load clinical overview. Please verify your connection or try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const rawName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ''}`.trim()
    : user?.user_metadata?.first_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
      : 'Physician';
  const doctorName = rawName.startsWith('Dr.') ? rawName : `Dr. ${rawName}`;
  const isAvailable = data?.isAvailable ?? true;

  const handleStartConsultation = (appt) => {
    setConsultModalError('');
    setActiveConsultationAppt(appt);
    setConsultationForm({
      chiefComplaint: appt.reasonForVisit || '',
      symptoms: '',
      diagnosis: '',
      clinicalNotes: '',
      treatmentPlan: '',
      followUpInstructions: 'Return in 7 days if symptoms persist.',
      status: 'COMPLETED',
    });
  };

  const handleSaveConsultation = async (e) => {
    e.preventDefault();
    if (!consultationForm.diagnosis.trim()) {
      setConsultModalError('Please enter a clinical diagnosis before saving.');
      return;
    }
    setSavingConsultation(true);
    setConsultModalError('');
    try {
      await doctorService.saveConsultation({
        appointmentId: activeConsultationAppt.id,
        patientId: activeConsultationAppt.patientId,
        ...consultationForm,
      });
      setActiveConsultationAppt(null);
      setBanner({ type: 'success', message: `Consultation saved for ${activeConsultationAppt.patientName}.` });
      await fetchDashboardData();
    } catch (err) {
      setConsultModalError(err.response?.data?.message || err.message || 'Could not save consultation.');
    } finally {
      setSavingConsultation(false);
    }
  };

  const handleSavePrescription = async (e) => {
    e.preventDefault();
    if (!rxForm.medicationName.trim() || !rxForm.dosage.trim()) {
      setRxModalError('Medication name and dosage are required.');
      return;
    }
    setSavingRx(true);
    setRxModalError('');
    try {
      await doctorService.createPrescription({
        patientId: quickRxAppt.patientId,
        ...rxForm,
      });
      setQuickRxAppt(null);
      setBanner({ type: 'success', message: `Digital prescription issued for ${quickRxAppt.patientName}.` });
      await fetchDashboardData();
    } catch (err) {
      setRxModalError(err.response?.data?.message || err.message || 'Could not issue prescription.');
    } finally {
      setSavingRx(false);
    }
  };

  const pendingCount = data?.pendingConsultationsCount ?? 0;
  const completedCount = data?.completedConsultationsCount ?? 0;
  const openSlotsCount = data?.todayScheduleSummary?.availableSlots ?? 0;
  const bookedSlotsCount = data?.todayScheduleSummary?.bookedSlots ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Clinical Suite"
        title={`${getGreeting()}, ${doctorName}`}
        subtitle={`${formatDate(new Date(), { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })} • ${data?.specialization || 'Attending Physician'}`}
        badge={
          <StatusBadge
            status={isAvailable ? 'ACTIVE' : 'INACTIVE'}
            label={isAvailable ? `On Duty • ${data?.specialization || 'Physician'}` : 'Off Duty'}
          />
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={fetchDashboardData}>
              <RefreshIcon size={15} />
              Refresh
            </Button>
            <Link to="/doctor/consultations" className="btn btn-primary btn-sm">
              <PlusIcon size={15} />
              New Consultation
            </Link>
          </>
        }
      />

      {banner && <ToastBanner type={banner.type} message={banner.message} onDismiss={() => setBanner(null)} />}

      {loading ? (
        <DashboardSkeleton cards={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDashboardData} />
      ) : (
        <>
          <div className="ms-kpi-grid">
            <StatCard label="Today's Appointments" value={data?.todayAppointmentsCount ?? 0} sublabel="Scheduled for today" tone="navy" icon={<CalendarIcon />} />
            <StatCard label="Pending Consultations" value={pendingCount} sublabel="Awaiting examination" tone="warning" icon={<ClockIcon />} />
            <StatCard label="Completed Consultations" value={completedCount} sublabel="Recorded encounters" tone="success" icon={<CheckCircleIcon />} />
            <StatCard label="Assigned Patients" value={data?.totalAssignedPatientsCount ?? 0} sublabel="Active care panel" tone="teal" icon={<UsersIcon />} />
          </div>

          <div className="ms-grid-asymmetric" style={{ marginBottom: '1.35rem' }}>
            <Card
              title="Today's Appointment Schedule"
              subtitle="Patients scheduled for clinical examination today"
              headerAction={
                <Link to="/doctor/appointments" className="btn btn-ghost btn-sm">
                  View Full Schedule →
                </Link>
              }
            >
              {!data?.todaySchedule || data.todaySchedule.length === 0 ? (
                <EmptyState
                  icon={<CalendarIcon size={22} />}
                  title="No appointments scheduled today"
                  description="Your calendar has no outpatient appointments scheduled for today."
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {data.todaySchedule.map((appt) => {
                    const isDone = appt.status === 'COMPLETED';
                    return (
                      <div
                        key={appt.id}
                        style={{
                          padding: '0.9rem 1rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-page)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.85rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0, flex: '1 1 240px' }}>
                          <div
                            style={{
                              minWidth: '78px',
                              textAlign: 'center',
                              padding: '0.45rem 0.6rem',
                              backgroundColor: 'var(--bg-surface)',
                              border: '1px solid var(--border-color)',
                              borderRadius: 'var(--radius-sm)',
                            }}
                          >
                            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--navy-900)' }}>
                              {formatTime(appt.scheduledStartTime)}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              {appt.appointmentType || 'Visit'}
                            </div>
                          </div>

                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{appt.patientName}</span>
                              <span style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-subtle)', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>
                                {appt.patientCode}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                              {appt.reasonForVisit || 'General Consultation'}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <StatusBadge status={appt.status} />
                          <Button variant="outline" size="sm" onClick={() => setSelectedAppt(appt)}>
                            Details
                          </Button>
                          {!isDone && appt.status !== 'CANCELLED' && (
                            <Button variant="primary" size="sm" onClick={() => handleStartConsultation(appt)}>
                              Start Consultation
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
              <Card
                title="Upcoming Consultations"
                subtitle="Queued patient visits"
                headerAction={
                  <span className="status-pill status-pill-teal">
                    {data?.upcomingConsultations?.length || 0} Queued
                  </span>
                }
              >
                {!data?.upcomingConsultations || data.upcomingConsultations.length === 0 ? (
                  <EmptyState title="Queue is clear" description="No additional upcoming appointments are queued." />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '300px', overflowY: 'auto' }}>
                    {data.upcomingConsultations.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        style={{
                          padding: '0.75rem 0.9rem',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-page)',
                          border: '1px solid var(--border-color)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--navy-900)' }}>
                            {item.patientName}{' '}
                            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 500 }}>({item.patientCode})</span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {item.reasonForVisit || 'General Clinical Review'}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--primary-700)' }}>
                            {formatTime(item.scheduledStartTime)}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {formatDate(item.scheduledStartTime, { month: 'short', day: 'numeric' })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card title="Clinical Workload & Slot Utilization" subtitle="Live breakdown of consultations & today's slots">
                <HorizontalBreakdownChart
                  items={[
                    { label: 'Completed Consultations', value: completedCount, color: '#15803D' },
                    { label: 'Pending Consultations', value: pendingCount, color: '#D97706' },
                    { label: 'Today Booked Slots', value: bookedSlotsCount, color: '#10243A' },
                    { label: 'Today Open Slots', value: openSlotsCount, color: '#0D9488' },
                  ]}
                />
              </Card>
            </div>
          </div>

          <div className="ms-grid-2">
            <Card
              title="Recent Patient Activity"
              subtitle="Latest recorded consultations"
              headerAction={<Link to="/doctor/consultations" className="btn btn-ghost btn-sm">All Consultations →</Link>}
            >
              {!data?.recentConsultations || data.recentConsultations.length === 0 ? (
                <EmptyState icon={<DocumentIcon size={20} />} title="No consultations recorded yet" description="Saved clinical notes and diagnoses will show up here." />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {data.recentConsultations.slice(0, 4).map((c) => (
                    <div key={c.id} style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-page)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--navy-900)' }}>{c.patientName}</span>
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{formatDate(c.consultationDate, { month: 'short', day: 'numeric' })}</span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--primary-700)', fontWeight: 600, marginTop: '0.2rem' }}>
                        Diagnosis: {c.diagnosis}
                      </div>
                      {c.treatmentPlan && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>Plan: {c.treatmentPlan}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card
              title="Diagnostic Lab Reports"
              subtitle="Recent laboratory orders & verified results (read-only)"
              headerAction={<Link to="/doctor/lab-reports" className="btn btn-ghost btn-sm">View Diagnostics →</Link>}
            >
              {!data?.pendingLabReports || data.pendingLabReports.length === 0 ? (
                <EmptyState icon={<FlaskIcon size={20} />} title="No lab reports on feed" description="Ordered laboratory investigations will appear here." />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {data.pendingLabReports.slice(0, 4).map((l) => (
                    <div key={l.id} style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-page)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{l.testName}</span>
                        <StatusBadge status={l.status} showDot={false} />
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                        Patient: {l.patientName} ({l.patientCode})
                      </div>
                      {l.resultSummary && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--primary-700)', marginTop: '0.15rem', fontWeight: 600 }}>
                          Result: {l.resultSummary}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card
              title="Recent Prescriptions"
              subtitle="Latest digital medication orders"
              headerAction={<Link to="/doctor/prescriptions" className="btn btn-ghost btn-sm">Rx History →</Link>}
            >
              {!data?.recentPrescriptions || data.recentPrescriptions.length === 0 ? (
                <EmptyState icon={<PillIcon size={20} />} title="No recent prescriptions" description="Issued medication orders will appear here." />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {data.recentPrescriptions.slice(0, 4).map((p) => (
                    <div key={p.id} style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-page)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{p.medicationName}</span>
                        <span className="status-pill status-pill-indigo">{p.dosage}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                        Patient: {p.patientName} • {p.frequency}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card
              title="Today's Practice Slots"
              subtitle="Open windows & booked schedule"
              headerAction={<Link to="/doctor/schedule" className="btn btn-ghost btn-sm">Full Schedule →</Link>}
            >
              <div className="ms-form-grid-2" style={{ marginBottom: '0.9rem' }}>
                <div style={{ padding: '0.7rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--success-bg)', border: '1px solid var(--success-border)', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--success)' }}>{openSlotsCount}</div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--success)' }}>Open Slots</div>
                </div>
                <div style={{ padding: '0.7rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--info-bg)', border: '1px solid var(--info-border)', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--info)' }}>{bookedSlotsCount}</div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--info)' }}>Booked Slots</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {data?.todayScheduleSummary?.openSlotTimes?.slice(0, 8).map((slot, idx) => (
                  <span key={idx} className="status-pill status-pill-neutral">{slot}</span>
                ))}
                {(data?.todayScheduleSummary?.openSlotTimes?.length || 0) === 0 && (
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No open windows remaining today.</span>
                )}
              </div>
            </Card>
          </div>
        </>
      )}

      {/* Consultation Modal */}
      <Modal
        isOpen={Boolean(activeConsultationAppt)}
        onClose={() => setActiveConsultationAppt(null)}
        title="Clinical Consultation Workspace"
        subtitle={activeConsultationAppt ? `${activeConsultationAppt.patientName} (${activeConsultationAppt.patientCode})` : ''}
        size="lg"
        footer={
          <>
            {activeConsultationAppt && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setRxModalError('');
                  setQuickRxAppt(activeConsultationAppt);
                }}
              >
                <PillIcon size={15} />
                + Add Prescription
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setActiveConsultationAppt(null)} disabled={savingConsultation}>
              Cancel
            </Button>
            <Button type="submit" form="doc-dash-consult-form" variant="primary" size="sm" loading={savingConsultation}>
              Save Consultation
            </Button>
          </>
        }
      >
        <form id="doc-dash-consult-form" onSubmit={handleSaveConsultation}>
          <ToastBanner type="error" message={consultModalError} onDismiss={() => setConsultModalError('')} />
          <div className="form-group">
            <label className="form-label" htmlFor="dash-consult-complaint">Chief Complaint</label>
            <input
              id="dash-consult-complaint"
              type="text"
              className="form-input"
              value={consultationForm.chiefComplaint}
              onChange={(e) => setConsultationForm({ ...consultationForm, chiefComplaint: e.target.value })}
            />
          </div>
          <div className="ms-form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="dash-consult-diagnosis">Clinical Diagnosis *</label>
              <input
                id="dash-consult-diagnosis"
                type="text"
                required
                className="form-input"
                placeholder="Primary clinical finding..."
                value={consultationForm.diagnosis}
                onChange={(e) => setConsultationForm({ ...consultationForm, diagnosis: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="dash-consult-status">Encounter Status</label>
              <select
                id="dash-consult-status"
                className="form-select"
                value={consultationForm.status}
                onChange={(e) => setConsultationForm({ ...consultationForm, status: e.target.value })}
              >
                <option value="COMPLETED">Completed</option>
                <option value="IN_PROGRESS">In Progress</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="dash-consult-symptoms">Observed Symptoms & Vitals</label>
            <input
              id="dash-consult-symptoms"
              type="text"
              className="form-input"
              placeholder="e.g. Fever 101°F, mild cough, BP 120/80"
              value={consultationForm.symptoms}
              onChange={(e) => setConsultationForm({ ...consultationForm, symptoms: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="dash-consult-notes">Clinical Notes</label>
            <textarea
              id="dash-consult-notes"
              rows={2}
              className="form-textarea"
              placeholder="Physical exam notes and internal clinical remarks..."
              value={consultationForm.clinicalNotes}
              onChange={(e) => setConsultationForm({ ...consultationForm, clinicalNotes: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="dash-consult-plan">Treatment Plan</label>
            <textarea
              id="dash-consult-plan"
              rows={2}
              className="form-textarea"
              value={consultationForm.treatmentPlan}
              onChange={(e) => setConsultationForm({ ...consultationForm, treatmentPlan: e.target.value })}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="dash-consult-followup">Follow-Up Instructions</label>
            <input
              id="dash-consult-followup"
              type="text"
              className="form-input"
              value={consultationForm.followUpInstructions}
              onChange={(e) => setConsultationForm({ ...consultationForm, followUpInstructions: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Quick Prescription Modal */}
      <Modal
        isOpen={Boolean(quickRxAppt)}
        onClose={() => setQuickRxAppt(null)}
        title="Issue Digital Prescription"
        subtitle={quickRxAppt ? `Patient: ${quickRxAppt.patientName} (${quickRxAppt.patientCode})` : ''}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setQuickRxAppt(null)} disabled={savingRx}>Cancel</Button>
            <Button type="submit" form="doc-quick-rx-form" variant="primary" size="sm" loading={savingRx}>
              Issue Prescription
            </Button>
          </>
        }
      >
        <form id="doc-quick-rx-form" onSubmit={handleSavePrescription}>
          <ToastBanner type="error" message={rxModalError} onDismiss={() => setRxModalError('')} />
          <div className="ms-form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="quick-rx-med">Medication Name *</label>
              <input id="quick-rx-med" type="text" required className="form-input" value={rxForm.medicationName} onChange={(e) => setRxForm({ ...rxForm, medicationName: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="quick-rx-dosage">Dosage *</label>
              <input id="quick-rx-dosage" type="text" required className="form-input" placeholder="e.g. 500mg" value={rxForm.dosage} onChange={(e) => setRxForm({ ...rxForm, dosage: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="quick-rx-freq">Frequency</label>
              <input id="quick-rx-freq" type="text" className="form-input" value={rxForm.frequency} onChange={(e) => setRxForm({ ...rxForm, frequency: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="quick-rx-dur">Duration</label>
              <input id="quick-rx-dur" type="text" className="form-input" value={rxForm.duration} onChange={(e) => setRxForm({ ...rxForm, duration: e.target.value })} />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="quick-rx-inst">Patient Instructions</label>
            <textarea id="quick-rx-inst" rows={2} className="form-textarea" value={rxForm.instructions} onChange={(e) => setRxForm({ ...rxForm, instructions: e.target.value })} />
          </div>
        </form>
      </Modal>

      {/* Appointment Details Modal */}
      <Modal
        isOpen={Boolean(selectedAppt)}
        onClose={() => setSelectedAppt(null)}
        title={`Appointment #${selectedAppt?.appointmentNumber || ''}`}
        subtitle={selectedAppt ? `${selectedAppt.patientName} (${selectedAppt.patientCode})` : ''}
        size="sm"
        footer={<Button variant="primary" size="sm" onClick={() => setSelectedAppt(null)}>Close</Button>}
      >
        {selectedAppt && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
            <div><strong>Status:</strong> <StatusBadge status={selectedAppt.status} /></div>
            <div><strong>Time:</strong> {formatTime(selectedAppt.scheduledStartTime)}</div>
            <div><strong>Reason:</strong> {selectedAppt.reasonForVisit || 'General Consultation'}</div>
            {selectedAppt.patientBloodGroup && <div><strong>Blood Group:</strong> {selectedAppt.patientBloodGroup}</div>}
            {selectedAppt.patientKnownAllergies && <div><strong>Known Allergies:</strong> {selectedAppt.patientKnownAllergies}</div>}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DoctorDashboard;
