import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import patientService from '../../services/patientService';

const getApiErrorMessage = (err, fallback) => {
  if (!err?.response) {
    return 'Network error: Unable to contact MediSphere medical records service. Please check your connection and retry.';
  }
  if (err.response.status === 401) {
    return 'Your authentication session has expired. Please sign in again.';
  }
  return err.response?.data?.message || fallback;
};

const getStatusStyle = (status) => {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') {
    return { bg: '#dcfce7', color: '#166534', border: '#bbf7d0', label: 'Completed' };
  }
  if (s === 'IN_PROGRESS') {
    return { bg: '#dbeafe', color: '#1e40af', border: '#bfdbfe', label: 'In Progress' };
  }
  return { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', label: s || 'Recorded' };
};

export const PatientMedicalRecordsPage = () => {
  const [searchParams] = useSearchParams();

  const [records, setRecords] = useState([]);
  const [patientProfile, setPatientProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') || '');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const requestSeqRef = useRef(0);

  // Details Modal State
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load baseline read-only patient health summary once
  useEffect(() => {
    let active = true;
    patientService
      .getProfile()
      .then((profile) => {
        if (active && profile) setPatientProfile(profile);
      })
      .catch(() => {
        // Non-blocking baseline summary
      });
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
      console.error('Failed to load patient medical records:', err);
      setError(getApiErrorMessage(err, 'Unable to load your Electronic Health Records. Please retry.'));
    } finally {
      if (reqId === requestSeqRef.current) {
        setLoading(false);
      }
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
      if (fresh) {
        setSelectedRecord(fresh);
      }
    } catch (err) {
      console.error('Failed to fetch individual medical record:', err);
      setDetailsError(getApiErrorMessage(err, 'Could not refresh individual consultation record from the server.'));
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

  const formatDate = (isoString) => {
    if (!isoString) return 'Not recorded';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return isoString;
    }
  };

  const formatDateTime = (isoString) => {
    if (!isoString) return 'Not recorded';
    try {
      return new Date(isoString).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const latestConsultation = records.length > 0 ? records[0] : null;
  const completedCount = records.filter((r) => (r.status || '').toUpperCase() === 'COMPLETED').length;

  return (
    <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#0d9488',
              backgroundColor: 'rgba(13, 148, 136, 0.1)',
              padding: '0.2rem 0.55rem',
              borderRadius: '4px',
              marginBottom: '0.35rem',
            }}
          >
            Electronic Health Records • Read-Only
          </span>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Medical Records &amp; Clinical History
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Review verified physician consultation summaries, diagnoses, treatment plans, and follow-up instructions.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={fetchRecords}
            style={{
              padding: '0.55rem 1rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ↻ Refresh Records
          </button>
          <Link
            to="/patient/prescriptions"
            style={{
              padding: '0.55rem 1.2rem',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              textDecoration: 'none',
              boxShadow: '0 2px 4px rgba(13, 148, 136, 0.25)',
            }}
          >
            View My Prescriptions →
          </Link>
        </div>
      </div>

      {/* Summary & Clinical Baseline Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.1rem 1.25rem',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
            Consultation Records
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}>
            {loading ? '—' : records.length}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            {completedCount} completed clinical visits
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.1rem 1.25rem',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
            Most Recent Consultation
          </div>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0d9488', margin: '0.45rem 0 0.2rem' }}>
            {loading ? '—' : latestConsultation ? formatDate(latestConsultation.consultationDate) : 'No visits yet'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
            {latestConsultation ? `${latestConsultation.doctorName || 'Doctor'}` : 'Recorded chronologically'}
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.1rem 1.25rem',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
            Blood Group &amp; Allergies
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', margin: '0.35rem 0 0.2rem' }}>
            {patientProfile?.bloodGroup || 'Not recorded'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
            Allergies: {patientProfile?.knownAllergies || 'None listed on profile'}
          </div>
        </div>
      </div>

      {/* Search & Date Filter Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1rem 1.25rem',
          marginBottom: '1.25rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '0.9rem',
          alignItems: 'end',
        }}
      >
        <div style={{ gridColumn: 'span 1' }}>
          <label htmlFor="records-search" style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
            Search Consultation History
          </label>
          <input
            id="records-search"
            type="text"
            placeholder="Diagnosis, doctor, specialization, complaint..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div>
          <label htmlFor="records-from-date" style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
            From Date
          </label>
          <input
            id="records-from-date"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 0.75rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div>
          <label htmlFor="records-to-date" style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
            To Date
          </label>
          <input
            id="records-to-date"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 0.75rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {(searchQuery || fromDate || toDate) && (
          <div>
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                width: '100%',
                height: '38px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#334155',
                fontSize: '0.825rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Records Chronological Timeline */}
      {loading ? (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '3rem 1rem', textAlign: 'center', color: '#64748b' }}>
          Loading your verified clinical consultation history...
        </div>
      ) : error ? (
        <div style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '12px', padding: '1.75rem', textAlign: 'center', color: '#be123c' }}>
          <p style={{ margin: '0 0 0.85rem', fontWeight: 600 }}>{error}</p>
          <button
            type="button"
            onClick={fetchRecords}
            style={{ padding: '0.5rem 1.15rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
          >
            Retry Connection
          </button>
        </div>
      ) : records.length === 0 ? (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '3rem 1.5rem', textAlign: 'center' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.35rem' }}>
            No consultation records found
          </h3>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: '0 0 1.25rem' }}>
            {searchQuery || fromDate || toDate
              ? 'No medical records match your current search or date filters.'
              : 'Completed consultation diagnoses and clinical summaries authored by your attending physician will appear here.'}
          </p>
          {(searchQuery || fromDate || toDate) && (
            <button
              type="button"
              onClick={handleResetFilters}
              style={{ padding: '0.5rem 1.15rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {records.map((rec) => {
            const badge = getStatusStyle(rec.status);
            return (
              <div
                key={rec.id}
                onClick={() => handleOpenRecord(rec)}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  padding: '1.35rem 1.5rem',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '0.9rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          fontFamily: 'monospace',
                          backgroundColor: '#f1f5f9',
                          color: '#0f172a',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                        }}
                      >
                        {rec.recordCode || 'REC'}
                      </span>
                      {rec.appointmentNumber && (
                        <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                          Visit #{rec.appointmentNumber}
                        </span>
                      )}
                      <span style={{ fontSize: '0.8rem', color: '#0d9488', fontWeight: 700 }}>
                        {formatDateTime(rec.consultationDate)}
                      </span>
                    </div>

                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      {rec.diagnosis || 'Clinical Consultation'}
                    </h2>
                    <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '0.2rem' }}>
                      <strong style={{ color: '#0f172a' }}>{rec.doctorName || 'Attending Physician'}</strong>
                      {rec.doctorSpecialization && (
                        <span style={{ color: '#0d9488', fontWeight: 600 }}> • {rec.doctorSpecialization}</span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '0.22rem 0.65rem',
                        borderRadius: '6px',
                        backgroundColor: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                      }}
                    >
                      {badge.label}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenRecord(rec);
                      }}
                      style={{
                        padding: '0.42rem 0.85rem',
                        borderRadius: '6px',
                        border: '1px solid #0d9488',
                        backgroundColor: 'rgba(13, 148, 136, 0.08)',
                        color: '#0f766e',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      View Record Details
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    padding: '0.85rem 1rem',
                    fontSize: '0.85rem',
                    color: '#334155',
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                    Permitted Consultation Summary
                  </div>
                  <div>{rec.consultationSummary || 'Consultation summary recorded by attending physician.'}</div>
                  {rec.followUpInstructions && (
                    <div style={{ marginTop: '0.55rem', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0', fontSize: '0.82rem', color: '#0f766e' }}>
                      <strong>Follow-Up Recommendation:</strong> {rec.followUpInstructions}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Medical Record Details Modal */}
      {selectedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '640px',
              padding: '1.75rem',
              boxShadow: '0 20px 30px rgba(0,0,0,0.18)',
              border: '1px solid #e2e8f0',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.15rem' }}>
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase' }}>
                  Verified Consultation Summary • Read-Only
                </div>
                <h2 id="record-modal-title" style={{ fontSize: '1.28rem', fontWeight: 800, color: '#0f172a', margin: '0.2rem 0 0' }}>
                  {selectedRecord.recordCode || 'Medical Record'} — {selectedRecord.diagnosis || 'Consultation'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close medical record modal"
                onClick={() => setSelectedRecord(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.35rem', color: '#64748b', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>

            {detailsLoading && (
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.8rem' }}>
                Verifying record ownership and loading latest consultation summary...
              </div>
            )}
            {detailsError && (
              <div style={{ padding: '0.65rem 0.85rem', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', color: '#92400e', fontSize: '0.8rem', marginBottom: '1rem' }}>
                {detailsError}
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '0.9rem',
                backgroundColor: '#f8fafc',
                padding: '1rem',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                marginBottom: '1.15rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Attending Physician</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                  {selectedRecord.doctorName || 'Doctor'}
                </div>
                {selectedRecord.doctorSpecialization && (
                  <div style={{ fontSize: '0.8rem', color: '#0d9488', fontWeight: 600 }}>
                    {selectedRecord.doctorSpecialization}
                  </div>
                )}
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Consultation Date</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a', marginTop: '0.15rem' }}>
                  {formatDateTime(selectedRecord.consultationDate)}
                </div>
                {selectedRecord.appointmentNumber && (
                  <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Appointment #{selectedRecord.appointmentNumber}</div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                  Clinical Diagnosis
                </div>
                <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #ccfbf1', backgroundColor: '#f0fdfa', color: '#0f766e', fontWeight: 700 }}>
                  {selectedRecord.diagnosis || 'Not recorded'}
                </div>
              </div>

              {selectedRecord.chiefComplaint && (
                <div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                    Presenting Complaint
                  </div>
                  <div style={{ padding: '0.7rem', borderRadius: '8px', border: '1px solid #e2e8f0', color: '#1e293b' }}>
                    {selectedRecord.chiefComplaint}
                  </div>
                </div>
              )}

              {selectedRecord.symptoms && (
                <div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                    Observed Symptoms &amp; Findings
                  </div>
                  <div style={{ padding: '0.7rem', borderRadius: '8px', border: '1px solid #e2e8f0', color: '#1e293b' }}>
                    {selectedRecord.symptoms}
                  </div>
                </div>
              )}

              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                  Treatment Plan &amp; Patient-Permitted Clinical Summary
                </div>
                <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', color: '#1e293b', lineHeight: 1.55 }}>
                  {selectedRecord.treatmentPlan || selectedRecord.consultationSummary || 'No treatment summary recorded.'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                  Follow-Up Recommendations
                </div>
                <div style={{ padding: '0.7rem', borderRadius: '8px', border: '1px solid #e2e8f0', color: '#334155' }}>
                  {selectedRecord.followUpInstructions || 'No follow-up instructions recorded.'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
              <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                Records are authored by clinicians and cannot be modified by patients.
              </span>
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <Link
                  to="/patient/prescriptions"
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid #0d9488',
                    backgroundColor: 'rgba(13, 148, 136, 0.08)',
                    color: '#0f766e',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  View Prescriptions
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  style={{
                    padding: '0.5rem 1.15rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#f8fafc',
                    color: '#334155',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientMedicalRecordsPage;
