import React, { useState, useEffect, useCallback } from 'react';
import laboratoryService from '../../services/laboratoryService';

export const LabPatientRecordsPage = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Patient History Modal
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await laboratoryService.getPatients(search);
      setPatients(data || []);
    } catch (err) {
      console.error('Failed to load lab patient directory:', err);
      setError('Unable to load patient records.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const handleOpenHistory = async (patient) => {
    setSelectedPatient(patient);
    setLoadingHistory(true);
    try {
      const data = await laboratoryService.getPatientHistory(patient.id);
      setHistory(data || []);
    } catch (err) {
      console.error('Failed to load patient lab history:', err);
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const formatDateTime = (isoString) => {
    if (!isoString) return '--:--';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return isoString;
    }
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Title Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          backgroundColor: '#ffffff',
          padding: '1.25rem 1.5rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Patient Diagnostic Directory
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Diagnostic histories and specimen archives scoped to laboratory examinations.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            style={{
              padding: '0.4rem 0.85rem',
              backgroundColor: '#f1f5f9',
              color: '#334155',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 700,
              border: '1px solid #cbd5e1',
            }}
          >
            {patients.length} Patient(s) with Diagnostic Orders
          </span>
        </div>
      </div>

      {/* Search Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1rem 1.25rem',
          display: 'flex',
          gap: '1rem',
          alignItems: 'center',
        }}
      >
        <div style={{ flex: 1, position: 'relative' }}>
          <span
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#94a3b8',
              display: 'flex',
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Search patient records by name, ID, or medical record number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              paddingLeft: '36px',
              paddingRight: '12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              backgroundColor: '#f8fafc',
            }}
          />
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c' }}>
          {error}
        </div>
      )}

      {/* Patients Table */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
          overflow: 'hidden',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Patient Name</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Patient Code</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Demographics</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Total Laboratory Tests</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Abnormal Flags</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Most Recent Test</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading patient diagnostic directory...
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748b' }}>
                    No patient records found with laboratory investigations.
                  </td>
                </tr>
              ) : (
                patients.map((pat) => (
                  <tr
                    key={pat.id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      transition: 'background-color 0.1s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '1rem 1.25rem' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{pat.name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{pat.phone || 'No phone'}</div>
                    </td>

                    <td style={{ padding: '1rem 1.25rem' }}>
                      <code style={{ fontSize: '0.8rem', backgroundColor: '#f1f5f9', padding: '3px 8px', borderRadius: '4px', color: '#0f172a', fontWeight: 600 }}>
                        {pat.patientCode || `ID #${pat.id}`}
                      </code>
                    </td>

                    <td style={{ padding: '1rem 1.25rem', color: '#475569' }}>
                      {pat.gender ? `${pat.gender}, ` : ''}{pat.age ? `${pat.age} yrs` : 'Age N/A'}
                    </td>

                    <td style={{ padding: '1rem 1.25rem' }}>
                      <span style={{ fontWeight: 700, color: '#0f172a' }}>{pat.totalTestsCount || 1}</span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', marginLeft: '0.35rem' }}>orders</span>
                    </td>

                    <td style={{ padding: '1rem 1.25rem' }}>
                      {(pat.abnormalTestsCount || 0) > 0 ? (
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '9999px', backgroundColor: '#fee2e2', color: '#b91c1c' }}>
                          {pat.abnormalTestsCount} Abnormal
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '9999px', backgroundColor: '#f0fdf4', color: '#15803d' }}>
                          All Normal
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '1rem 1.25rem', color: '#64748b', fontSize: '0.8rem' }}>
                      {formatDateTime(pat.lastTestDate)}
                    </td>

                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenHistory(pat)}
                        style={{
                          padding: '0.35rem 0.85rem',
                          backgroundColor: '#0d9488',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '0.775rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Lab History →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Patient Lab History Modal */}
      {selectedPatient && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              maxWidth: '720px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '85vh',
            }}
          >
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#f8fafc',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                  Diagnostic Record History
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  {selectedPatient.name} • {selectedPatient.patientCode || `ID #${selectedPatient.id}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#64748b', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
              {loadingHistory ? (
                <div style={{ padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
                  Loading patient laboratory timeline...
                </div>
              ) : history.length === 0 ? (
                <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                  No historical diagnostic reports found for this patient.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {history.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: '1rem',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.4rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.925rem' }}>
                          {item.testName}
                        </div>
                        {item.isAbnormal ? (
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#b91c1c' }}>
                            ABNORMAL
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', backgroundColor: '#f0fdf4', color: '#15803d' }}>
                            NORMAL
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: '0.825rem', color: '#475569' }}>
                        <strong>Findings:</strong> {item.resultSummary || 'Report logged.'}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                        <span>Barcode: <code>{item.sampleBarcode || 'N/A'}</code></span>
                        <span>Reference: {item.normalRange || 'Standard'}</span>
                        <span>{formatDateTime(item.orderedAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', backgroundColor: '#f8fafc' }}>
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                style={{
                  padding: '0.5rem 1.25rem',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close Directory
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LabPatientRecordsPage;

