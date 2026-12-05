import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import patientService from '../../services/patientService';

const getApiErrorMessage = (err, fallback) => {
  if (!err?.response) {
    return 'Network error: Unable to reach MediSphere prescription service. Please verify your connection and retry.';
  }
  if (err.response.status === 401) {
    return 'Your authentication session has expired. Please sign in again.';
  }
  return err.response?.data?.message || fallback;
};

const getStatusBadge = (status) => {
  const s = (status || 'ACTIVE').toUpperCase();
  if (s === 'ACTIVE') {
    return { bg: '#dcfce7', color: '#166534', border: '#bbf7d0', label: 'Active' };
  }
  if (s === 'COMPLETED') {
    return { bg: '#dbeafe', color: '#1e40af', border: '#bfdbfe', label: 'Completed' };
  }
  if (s === 'CANCELLED') {
    return { bg: '#fee2e2', color: '#991b1b', border: '#fecaca', label: 'Cancelled' };
  }
  if (s === 'EXPIRED') {
    return { bg: '#fef3c7', color: '#92400e', border: '#fde68a', label: 'Expired' };
  }
  return { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', label: s };
};

export const PatientPrescriptionsPage = () => {
  const [searchParams] = useSearchParams();

  const [allPrescriptions, setAllPrescriptions] = useState([]);
  const [patientProfile, setPatientProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [statusTab, setStatusTab] = useState('ALL'); // 'ALL', 'ACTIVE', 'PAST'
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') || '');
  const requestSeqRef = useRef(0);

  // Details & Print state
  const [selectedRx, setSelectedRx] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);
  const [printTarget, setPrintTarget] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch patient profile metadata once for printable prescription header
  useEffect(() => {
    let active = true;
    patientService
      .getProfile()
      .then((profile) => {
        if (active && profile) setPatientProfile(profile);
      })
      .catch(() => {
        // Optional header metadata
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchPrescriptions = useCallback(async () => {
    const reqId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const data = await patientService.getPrescriptions({
        search: debouncedSearch,
      });
      if (reqId !== requestSeqRef.current) return;
      setAllPrescriptions(Array.isArray(data) ? data : []);
    } catch (err) {
      if (reqId !== requestSeqRef.current) return;
      console.error('Failed to load patient prescriptions:', err);
      setError(getApiErrorMessage(err, 'Unable to load your prescriptions. Please retry.'));
    } finally {
      if (reqId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchPrescriptions();
  }, [fetchPrescriptions]);

  const handleViewDetails = async (rx) => {
    setSelectedRx(rx);
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const fresh = await patientService.getPrescriptionDetails(rx.id);
      if (fresh) {
        setSelectedRx(fresh);
      }
    } catch (err) {
      console.error('Failed to fetch individual prescription details:', err);
      setDetailsError(getApiErrorMessage(err, 'Could not refresh prescription details from the server.'));
    } finally {
      setDetailsLoading(false);
    }
  };

  const handlePrintPrescription = (rx) => {
    setPrintTarget(rx);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const formatDate = (isoString) => {
    if (!isoString) return 'Not recorded';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return isoString;
    }
  };

  const isActiveStatus = (status) => (status || 'ACTIVE').toUpperCase() === 'ACTIVE';

  const activeCount = allPrescriptions.filter((rx) => isActiveStatus(rx.status)).length;
  const pastCount = allPrescriptions.filter((rx) => !isActiveStatus(rx.status)).length;

  const visiblePrescriptions = allPrescriptions.filter((rx) => {
    if (statusTab === 'ACTIVE') return isActiveStatus(rx.status);
    if (statusTab === 'PAST') return !isActiveStatus(rx.status);
    return true;
  });

  const activePrintList = printTarget ? [printTarget] : visiblePrescriptions;

  return (
    <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
      {/* Print Stylesheet */}
      <style>{`
        @media print {
          aside, header, .no-print {
            display: none !important;
          }
          body {
            background: #ffffff !important;
            color: #0f172a !important;
          }
          .printable-prescription-sheet {
            display: block !important;
            border: 1px solid #cbd5e1 !important;
            padding: 1.5rem !important;
          }
        }
        @media screen {
          .printable-prescription-sheet {
            display: none;
          }
        }
      `}</style>

      {/* Screen Workspace */}
      <div className="no-print">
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
              Pharmacy &amp; Medication Orders • Read-Only
            </span>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              My Prescriptions
            </h1>
            <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Review active and past doctor-prescribed medications, dosage instructions, and printable prescription slips.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={fetchPrescriptions}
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
              ↻ Refresh
            </button>
            {visiblePrescriptions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPrintTarget(null);
                  setTimeout(() => window.print(), 80);
                }}
                style={{
                  padding: '0.55rem 1.1rem',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ⎙ Print Filtered List
              </button>
            )}
            <Link
              to="/patient/medical-records"
              style={{
                padding: '0.55rem 1.15rem',
                backgroundColor: '#0d9488',
                color: '#ffffff',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                textDecoration: 'none',
                boxShadow: '0 2px 4px rgba(13, 148, 136, 0.25)',
              }}
            >
              Medical Records →
            </Link>
          </div>
        </div>

        {/* Summary Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          {[
            { label: 'Total Prescriptions', value: allPrescriptions.length, color: '#0f172a', sub: 'All verified orders' },
            { label: 'Active Medications', value: activeCount, color: '#166534', sub: 'Current active courses' },
            { label: 'Past Prescriptions', value: pastCount, color: '#1e40af', sub: 'Completed or closed orders' },
          ].map((card) => (
            <div
              key={card.label}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                padding: '1.1rem 1.25rem',
                boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                {card.label}
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: card.color, margin: '0.25rem 0' }}>
                {loading ? '—' : card.value}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{card.sub}</div>
            </div>
          ))}
        </div>

        {/* Tabs & Search Toolbar */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1rem 1.25rem',
            marginBottom: '1.25rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {[
              { key: 'ALL', label: `All (${allPrescriptions.length})` },
              { key: 'ACTIVE', label: `Active (${activeCount})` },
              { key: 'PAST', label: `Past (${pastCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusTab(tab.key)}
                style={{
                  padding: '0.45rem 0.95rem',
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: statusTab === tab.key ? '#0d9488' : '#e2e8f0',
                  backgroundColor: statusTab === tab.key ? '#0d9488' : '#f8fafc',
                  color: statusTab === tab.key ? '#ffffff' : '#475569',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ flex: '1 1 260px', maxWidth: '360px' }}>
            <label htmlFor="prescription-search" style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
              Search prescriptions
            </label>
            <input
              id="prescription-search"
              type="text"
              placeholder="Search medicine, Rx ID, doctor..."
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
        </div>

        {/* Prescriptions List */}
        {loading ? (
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '3rem 1rem', textAlign: 'center', color: '#64748b' }}>
            Loading your verified prescriptions...
          </div>
        ) : error ? (
          <div style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '12px', padding: '1.75rem', textAlign: 'center', color: '#be123c' }}>
            <p style={{ margin: '0 0 0.85rem', fontWeight: 600 }}>{error}</p>
            <button
              type="button"
              onClick={fetchPrescriptions}
              style={{ padding: '0.5rem 1.15rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
            >
              Retry Connection
            </button>
          </div>
        ) : visiblePrescriptions.length === 0 ? (
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '3rem 1.5rem', textAlign: 'center' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.35rem' }}>
              No prescriptions found
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.875rem', margin: '0 0 1.25rem' }}>
              {statusTab === 'ALL' && !searchQuery
                ? 'You do not have any digital prescriptions issued yet.'
                : 'No prescriptions match the selected status tab or search term.'}
            </p>
            {(statusTab !== 'ALL' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStatusTab('ALL');
                  setSearchQuery('');
                  setDebouncedSearch('');
                }}
                style={{ padding: '0.5rem 1.15rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
              >
                Show All Prescriptions
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {visiblePrescriptions.map((rx) => {
              const badge = getStatusBadge(rx.status);
              return (
                <div
                  key={rx.id}
                  onClick={() => handleViewDetails(rx)}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    padding: '1.25rem 1.5rem',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.9rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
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
                          {rx.prescriptionCode || 'RX'}
                        </span>
                        <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
                          Prescribed {formatDate(rx.prescribedAt)}
                        </span>
                      </div>

                      <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                        {rx.medicationName} <span style={{ color: '#0d9488', fontWeight: 700 }}>• {rx.dosage}</span>
                      </h2>
                      <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '0.2rem' }}>
                        Prescribed by <strong style={{ color: '#0f172a' }}>{rx.doctorName || 'Doctor'}</strong>
                        {rx.doctorSpecialization && (
                          <span style={{ color: '#0d9488', fontWeight: 600 }}> ({rx.doctorSpecialization})</span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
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
                        onClick={() => handleViewDetails(rx)}
                        style={{
                          padding: '0.42rem 0.75rem',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#ffffff',
                          color: '#334155',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintPrescription(rx)}
                        style={{
                          padding: '0.42rem 0.75rem',
                          borderRadius: '6px',
                          border: '1px solid #0d9488',
                          backgroundColor: 'rgba(13, 148, 136, 0.08)',
                          color: '#0f766e',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        ⎙ Print
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
                      gap: '0.75rem',
                      backgroundColor: '#f8fafc',
                      padding: '0.8rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Frequency</div>
                      <div style={{ fontWeight: 600, color: '#0f172a', marginTop: '0.15rem' }}>{rx.frequency || 'Not specified'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Duration</div>
                      <div style={{ fontWeight: 600, color: '#0f172a', marginTop: '0.15rem' }}>{rx.duration || 'Not specified'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Quantity</div>
                      <div style={{ fontWeight: 600, color: '#0f172a', marginTop: '0.15rem' }}>
                        {rx.quantity !== null && rx.quantity !== undefined ? rx.quantity : 'Not specified'}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Instructions</div>
                      <div style={{ fontWeight: 500, color: '#334155', marginTop: '0.15rem' }}>{rx.instructions || 'Take as directed'}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Prescription Details Modal */}
      {selectedRx && (
        <div
          className="no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rx-modal-title"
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
              maxWidth: '580px',
              padding: '1.75rem',
              boxShadow: '0 20px 30px rgba(0,0,0,0.18)',
              border: '1px solid #e2e8f0',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.1rem' }}>
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase' }}>
                  Verified Prescription Order • Read-Only
                </div>
                <h2 id="rx-modal-title" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0.2rem 0 0' }}>
                  {selectedRx.prescriptionCode || 'Prescription'} — {selectedRx.medicationName}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close prescription modal"
                onClick={() => setSelectedRx(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.35rem', color: '#64748b', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>

            {detailsLoading && (
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.75rem' }}>
                Verifying latest prescription status...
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
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '0.9rem',
                backgroundColor: '#f8fafc',
                padding: '1rem',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                marginBottom: '1.15rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Prescribing Doctor</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                  {selectedRx.doctorName || 'Doctor'}
                </div>
                {selectedRx.doctorSpecialization && (
                  <div style={{ fontSize: '0.8rem', color: '#0d9488', fontWeight: 600 }}>
                    {selectedRx.doctorSpecialization}
                  </div>
                )}
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Date Issued &amp; Status</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a', marginTop: '0.15rem' }}>
                  {formatDate(selectedRx.prescribedAt)}
                </div>
                <div style={{ marginTop: '0.25rem' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      padding: '0.18rem 0.55rem',
                      borderRadius: '5px',
                      backgroundColor: getStatusBadge(selectedRx.status).bg,
                      color: getStatusBadge(selectedRx.status).color,
                      border: `1px solid ${getStatusBadge(selectedRx.status).border}`,
                    }}
                  >
                    {getStatusBadge(selectedRx.status).label}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '1rem', fontSize: '0.85rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Medicine Name</div>
                <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>{selectedRx.medicationName}</div>
              </div>
              <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Dosage</div>
                <div style={{ fontWeight: 700, color: '#0d9488', marginTop: '0.2rem' }}>{selectedRx.dosage || 'Not specified'}</div>
              </div>
              <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Frequency</div>
                <div style={{ fontWeight: 600, color: '#0f172a', marginTop: '0.2rem' }}>{selectedRx.frequency || 'Not specified'}</div>
              </div>
              <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Duration &amp; Quantity</div>
                <div style={{ fontWeight: 600, color: '#0f172a', marginTop: '0.2rem' }}>
                  {selectedRx.duration || 'Not specified'}
                  {selectedRx.quantity !== null && selectedRx.quantity !== undefined ? ` • Qty: ${selectedRx.quantity}` : ''}
                </div>
              </div>
            </div>

            {selectedRx.diagnosis && (
              <div style={{ marginBottom: '0.9rem', fontSize: '0.85rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                  Associated Diagnosis
                </div>
                <div style={{ padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid #ccfbf1', backgroundColor: '#f0fdfa', color: '#0f766e', fontWeight: 600 }}>
                  {selectedRx.diagnosis}
                </div>
              </div>
            )}

            <div style={{ marginBottom: '1.25rem', fontSize: '0.85rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                Administration Instructions
              </div>
              <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', color: '#1e293b', lineHeight: 1.5 }}>
                {selectedRx.instructions || 'Take as directed by your physician.'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
              <span style={{ fontSize: '0.74rem', color: '#64748b', fontFamily: 'monospace' }}>
                ID: {selectedRx.id}
              </span>
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <button
                  type="button"
                  onClick={() => handlePrintPrescription(selectedRx)}
                  style={{
                    padding: '0.5rem 1.05rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#0d9488',
                    color: '#ffffff',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ⎙ Print Prescription
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRx(null)}
                  style={{
                    padding: '0.5rem 1rem',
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

      {/* Dedicated Print-Friendly Prescription Sheet */}
      <div className="printable-prescription-sheet">
        <div style={{ borderBottom: '2px solid #0f172a', paddingBottom: '0.85rem', marginBottom: '1.15rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>MediSphere Hospital System</div>
            <div style={{ fontSize: '0.82rem', color: '#475569' }}>Verified Digital Prescription Record</div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.8rem', color: '#334155' }}>
            <div><strong>Patient:</strong> {patientProfile?.fullName || 'Verified Patient'}</div>
            <div><strong>Patient Code:</strong> {patientProfile?.patientCode || '—'}</div>
            <div><strong>Printed:</strong> {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
          </div>
        </div>

        {activePrintList.map((rx) => (
          <div
            key={rx.id}
            style={{
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              padding: '1rem',
              marginBottom: '0.9rem',
              pageBreakInside: 'avoid',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <strong style={{ fontSize: '1.05rem', color: '#0f172a' }}>
                {rx.medicationName} — {rx.dosage}
              </strong>
              <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 700 }}>
                {rx.prescriptionCode || rx.id} ({rx.status || 'ACTIVE'})
              </span>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#334155', marginBottom: '0.35rem' }}>
              <strong>Prescriber:</strong> {rx.doctorName || 'Doctor'}
              {rx.doctorSpecialization ? ` (${rx.doctorSpecialization})` : ''} • <strong>Date:</strong> {formatDate(rx.prescribedAt)}
            </div>
            <div style={{ fontSize: '0.85rem', color: '#334155', marginBottom: '0.35rem' }}>
              <strong>Frequency:</strong> {rx.frequency || 'Not specified'} • <strong>Duration:</strong> {rx.duration || 'Not specified'}
              {rx.quantity !== null && rx.quantity !== undefined ? ` • Quantity: ${rx.quantity}` : ''}
            </div>
            <div style={{ fontSize: '0.85rem', color: '#0f172a' }}>
              <strong>Instructions:</strong> {rx.instructions || 'Take as directed.'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PatientPrescriptionsPage;
