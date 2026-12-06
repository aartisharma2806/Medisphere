import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import patientService from '../../services/patientService';
import { formatDate, formatDateTime } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ToastBanner from '../../components/common/ToastBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ActivityIcon, DocumentIcon, PillIcon, RefreshIcon } from '../../components/common/Icons';

export const PatientMedicalRecordsPage = () => {
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState([]);
  const [patientProfile, setPatientProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') || '');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const requestSeqRef = useRef(0);

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    patientService
      .getProfile()
      .then((profile) => {
        if (active && profile) setPatientProfile(profile);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fetchRecords = useCallback(async () => {
    const reqId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const data = await patientService.getMedicalRecords({
        search: debouncedSearch,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      if (reqId !== requestSeqRef.current) return;
      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      if (reqId !== requestSeqRef.current) return;
      setError(err.response?.data?.message || 'Unable to load your Electronic Health Records. Please retry.');
    } finally {
      if (reqId === requestSeqRef.current) setLoading(false);
    }
  }, [debouncedSearch, fromDate, toDate]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleOpenRecord = async (record) => {
    setSelectedRecord(record);
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const fresh = await patientService.getMedicalRecordDetails(record.id);
      if (fresh) setSelectedRecord(fresh);
    } catch (err) {
      setDetailsError(err.response?.data?.message || 'Could not refresh individual consultation record from the server.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setFromDate('');
    setToDate('');
  };

  const latestConsultation = records.length > 0 ? records[0] : null;
  const completedCount = records.filter((r) => (r.status || '').toUpperCase() === 'COMPLETED').length;

  return (
    <div>
      <PageHeader
        eyebrow="Electronic Health Records • Read-Only"
        title="Medical Records & Clinical History"
        subtitle="Review verified physician consultation summaries, diagnoses, treatment plans, and follow-up instructions."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={fetchRecords}>
              <RefreshIcon size={15} />
              Refresh Records
            </Button>
            <Link to="/patient/prescriptions" className="btn btn-primary btn-sm">
              <PillIcon size={15} />
              View Prescriptions →
            </Link>
          </>
        }
      />

      <div className="ms-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        <StatCard
          label="Consultation Records"
          value={loading ? '—' : records.length}
          sublabel={`${completedCount} completed encounter(s)`}
          tone="navy"
          icon={<DocumentIcon />}
        />
        <StatCard
          label="Most Recent Visit"
          value={loading ? '—' : latestConsultation ? formatDate(latestConsultation.consultationDate) : 'No visits yet'}
          sublabel={latestConsultation ? latestConsultation.doctorName || 'Doctor' : 'Chronological order'}
          tone="teal"
          icon={<ActivityIcon />}
        />
        <StatCard
          label="Blood Group & Allergies"
          value={patientProfile?.bloodGroup || 'Not recorded'}
          sublabel={`Allergies: ${patientProfile?.knownAllergies || 'None listed on profile'}`}
          tone="indigo"
          icon={<DocumentIcon />}
        />
      </div>

      <div className="filter-bar">
        <div className="filter-group" style={{ width: '100%' }}>
          <div style={{ flex: '1 1 230px' }}>
            <label htmlFor="records-search" className="form-label">Search Consultation History</label>
            <input
              id="records-search"
              type="search"
              className="form-input"
              placeholder="Diagnosis, doctor, specialization, complaint..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div style={{ flex: '0 1 180px' }}>
            <label htmlFor="records-from-date" className="form-label">From Date</label>
            <input
              id="records-from-date"
              type="date"
              className="form-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div style={{ flex: '0 1 180px' }}>
            <label htmlFor="records-to-date" className="form-label">To Date</label>
            <input
              id="records-to-date"
              type="date"
              className="form-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          {(searchQuery || fromDate || toDate) && (
            <div style={{ alignSelf: 'end' }}>
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading verified consultation records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchRecords} />
      ) : records.length === 0 ? (
        <EmptyState
          title="No consultation records found"
          description={
            searchQuery || fromDate || toDate
              ? 'No medical records match your current search or date filters.'
              : 'Completed consultation diagnoses and clinical summaries authored by your attending physician will appear here.'
          }
          action={
            (searchQuery || fromDate || toDate) && (
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                Clear Filters
              </Button>
            )
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {records.map((rec) => (
            <Card key={rec.id} interactive>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '0.75rem' }}>
                <div style={{ minWidth: 0, flex: '1 1 280px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--navy-900)',
                        padding: '0.18rem 0.5rem',
                        borderRadius: '4px',
                      }}
                    >
                      {rec.recordCode || 'REC'}
                    </span>
                    {rec.appointmentNumber && (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        Visit #{rec.appointmentNumber}
                      </span>
                    )}
                    <StatusBadge status={rec.status} />
                  </div>
                  <h3 style={{ fontSize: '1.075rem', margin: '0 0 0.25rem' }}>{rec.diagnosis || 'Clinical Consultation'}</h3>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    <strong>{rec.doctorName || 'Attending Physician'}</strong>
                    {rec.doctorSpecialization ? ` (${rec.doctorSpecialization})` : ''} • {formatDateTime(rec.consultationDate)}
                  </div>
                </div>

                <Button variant="outline" size="sm" onClick={() => handleOpenRecord(rec)}>
                  View Full Summary
                </Button>
              </div>

              {(rec.treatmentPlan || rec.consultationSummary || rec.followUpInstructions) && (
                <div style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-page)', border: '1px solid var(--border-color)', fontSize: '0.86rem', color: 'var(--text-main)' }}>
                  <div>
                    <strong>Summary:</strong> {rec.treatmentPlan || rec.consultationSummary || 'Recorded in encounter details.'}
                  </div>
                  {rec.followUpInstructions && (
                    <div style={{ marginTop: '0.3rem', color: 'var(--primary-700)' }}>
                      <strong>Follow-up:</strong> {rec.followUpInstructions}
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title={selectedRecord ? `${selectedRecord.recordCode || 'Medical Record'} — ${selectedRecord.diagnosis || 'Consultation'}` : ''}
        subtitle="Verified Consultation Summary • Read-Only"
        size="lg"
        footer={
          <>
            <Link to="/patient/prescriptions" className="btn btn-outline btn-sm">
              View Prescriptions
            </Link>
            <Button variant="primary" size="sm" onClick={() => setSelectedRecord(null)}>
              Close
            </Button>
          </>
        }
      >
        {detailsLoading && <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Refreshing latest record...</p>}
        <ToastBanner type="warning" message={detailsError} onDismiss={() => setDetailsError(null)} />

        {selectedRecord && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
            <div className="ms-form-grid-2" style={{ backgroundColor: 'var(--bg-page)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div>
                <div className="form-label">Attending Physician</div>
                <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{selectedRecord.doctorName || 'Doctor'}</div>
                {selectedRecord.doctorSpecialization && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--primary-700)', fontWeight: 600 }}>
                    {selectedRecord.doctorSpecialization}
                  </div>
                )}
              </div>
              <div>
                <div className="form-label">Consultation Date</div>
                <div style={{ fontWeight: 600 }}>{formatDateTime(selectedRecord.consultationDate)}</div>
                {selectedRecord.appointmentNumber && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Appointment #{selectedRecord.appointmentNumber}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="form-label" style={{ marginBottom: '0.25rem' }}>Clinical Diagnosis</div>
              <div style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--primary-200)', backgroundColor: 'var(--primary-50)', color: 'var(--primary-800)', fontWeight: 700 }}>
                {selectedRecord.diagnosis || 'Not recorded'}
              </div>
            </div>

            {selectedRecord.chiefComplaint && (
              <div>
                <div className="form-label" style={{ marginBottom: '0.25rem' }}>Presenting Complaint</div>
                <div style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                  {selectedRecord.chiefComplaint}
                </div>
              </div>
            )}

            {selectedRecord.symptoms && (
              <div>
                <div className="form-label" style={{ marginBottom: '0.25rem' }}>Observed Symptoms & Findings</div>
                <div style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                  {selectedRecord.symptoms}
                </div>
              </div>
            )}

            <div>
              <div className="form-label" style={{ marginBottom: '0.25rem' }}>Treatment Plan & Clinical Summary</div>
              <div style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', lineHeight: 1.55 }}>
                {selectedRecord.treatmentPlan || selectedRecord.consultationSummary || 'No treatment summary recorded.'}
              </div>
            </div>

            <div>
              <div className="form-label" style={{ marginBottom: '0.25rem' }}>Follow-Up Recommendations</div>
              <div style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                {selectedRecord.followUpInstructions || 'No follow-up instructions recorded.'}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PatientMedicalRecordsPage;
