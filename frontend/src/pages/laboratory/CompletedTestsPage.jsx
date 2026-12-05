import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import laboratoryService from '../../services/laboratoryService';

export const CompletedTestsPage = () => {
  const { profile } = useAuth();
  const [completedTests, setCompletedTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterAbnormal, setFilterAbnormal] = useState('ALL');
  const [filterSignoff, setFilterSignoff] = useState('ALL');
  const [viewingTest, setViewingTest] = useState(null);
  const [finalizingId, setFinalizingId] = useState(null);

  const fetchCompleted = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [completedData, inProgressData] = await Promise.all([
        laboratoryService.getTestRequests({ status: 'COMPLETED', search }),
        laboratoryService.getTestRequests({ status: 'IN_PROGRESS', search }),
      ]);
      const awaitingFinalization = (inProgressData || []).filter(
        (t) => t.resultSummary && t.resultSummary.trim().length > 0 && !t.finalizedAt
      );
      const merged = [...awaitingFinalization, ...(completedData || [])];
      setCompletedTests(merged);
    } catch (err) {
      console.error('Failed to load completed tests:', err);
      setError('Unable to load completed test records.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchCompleted();
  }, [fetchCompleted]);

  const handleFinalize = async (testId) => {
    setFinalizingId(testId);
    try {
      const signerName = profile?.firstName
        ? `${profile.firstName} ${profile.lastName || ''}`.trim()
        : '';
      await laboratoryService.finalizeReport(testId, signerName);
      await fetchCompleted();
    } catch (err) {
      console.error('Failed to finalize report:', err);
      alert(err?.response?.data?.message || 'Error verifying and finalizing diagnostic report.');
    } finally {
      setFinalizingId(null);
    }
  };

  const pendingFinalizationCount = completedTests.filter((t) => !t.finalizedAt).length;
  const finalizedCount = completedTests.filter((t) => Boolean(t.finalizedAt)).length;

  const filtered = completedTests.filter((t) => {
    if (filterAbnormal === 'ABNORMAL' && !t.isAbnormal) return false;
    if (filterAbnormal === 'NORMAL' && t.isAbnormal) return false;
    if (filterSignoff === 'PENDING_SIGNOFF' && t.finalizedAt) return false;
    if (filterSignoff === 'FINALIZED' && !t.finalizedAt) return false;
    return true;
  });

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
            Completed Diagnostic Investigations
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Reviewed laboratory assays awaiting final clinical sign-off and distribution to patient medical charts.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <span style={{ padding: '0.35rem 0.75rem', borderRadius: '9999px', fontSize: '0.78rem', fontWeight: 700, backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
            {pendingFinalizationCount} Pending Finalization
          </span>
          <span style={{ padding: '0.35rem 0.75rem', borderRadius: '9999px', fontSize: '0.78rem', fontWeight: 700, backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>
            {finalizedCount} Verified & Finalized
          </span>
          <Link
            to="/laboratory/reports"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.55rem 1rem',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 600,
              textDecoration: 'none',
              boxShadow: '0 2px 4px rgba(13, 148, 136, 0.2)',
            }}
          >
            <span>View Verified Reports Archive →</span>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1rem 1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ flex: 1, minWidth: '260px', position: 'relative' }}>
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
            placeholder="Search completed tests by patient, test name, or barcode..."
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

        <select
          aria-label="Filter by sign-off status"
          value={filterSignoff}
          onChange={(e) => setFilterSignoff(e.target.value)}
          style={{
            height: '38px',
            padding: '0 0.75rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '0.825rem',
            backgroundColor: '#ffffff',
            color: '#334155',
            fontWeight: 500,
          }}
        >
          <option value="ALL">All Sign-off States</option>
          <option value="PENDING_SIGNOFF">Needs Finalization</option>
          <option value="FINALIZED">Verified & Finalized</option>
        </select>

        <select
          aria-label="Filter by clinical evaluation"
          value={filterAbnormal}
          onChange={(e) => setFilterAbnormal(e.target.value)}
          style={{
            height: '38px',
            padding: '0 0.75rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '0.825rem',
            backgroundColor: '#ffffff',
            color: '#334155',
            fontWeight: 500,
          }}
        >
          <option value="ALL">All Completed Tests</option>
          <option value="ABNORMAL">Critical Abnormal Findings Only</option>
          <option value="NORMAL">Normal / Within Range Only</option>
        </select>
      </div>

      {/* Error state */}
      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c' }}>
          {error}
        </div>
      )}

      {/* Table */}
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
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Test Name & Code</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Patient</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Measured Findings</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Reference Limits</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Evaluation</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Sign-off Status</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading completed diagnostic evaluations...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748b' }}>
                    No completed tests found matching current search.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      transition: 'background-color 0.1s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '1rem 1.25rem' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.testName}</div>
                      <code style={{ fontSize: '0.75rem', color: '#64748b' }}>{item.sampleBarcode || 'N/A'}</code>
                    </td>

                    <td style={{ padding: '1rem 1.25rem' }}>
                      <div style={{ fontWeight: 600, color: '#1e293b' }}>{item.patientName || `Patient #${item.patientId}`}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{item.patientCode || 'PAT-000'}</div>
                    </td>

                    <td style={{ padding: '1rem 1.25rem', maxWidth: '240px' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.resultSummary || 'Results recorded.'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        {item.technicianNotes || 'Automated assay'}
                      </div>
                    </td>

                    <td style={{ padding: '1rem 1.25rem', color: '#475569', fontSize: '0.8rem' }}>
                      {item.normalRange || 'Standard'}
                    </td>

                    <td style={{ padding: '1rem 1.25rem' }}>
                      {item.isAbnormal ? (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '9999px',
                            backgroundColor: '#fee2e2',
                            color: '#b91c1c',
                            border: '1px solid #fca5a5',
                          }}
                        >
                          CRITICAL ABNORMAL
                        </span>
                      ) : (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '9999px',
                            backgroundColor: '#f0fdf4',
                            color: '#15803d',
                            border: '1px solid #bbf7d0',
                          }}
                        >
                          NORMAL
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '1rem 1.25rem' }}>
                      {item.finalizedAt ? (
                        <div>
                          <span style={{ fontSize: '0.75rem', color: '#15803d', fontWeight: 700 }}>
                            Verified & Finalized
                          </span>
                          {item.finalizedBy && (
                            <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                              By {item.finalizedBy}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 700 }}>
                          Needs Finalization
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={() => setViewingTest(item)}
                          style={{
                            padding: '0.35rem 0.65rem',
                            backgroundColor: '#f8fafc',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            fontSize: '0.775rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            color: '#334155',
                          }}
                        >
                          View
                        </button>
                        {!item.finalizedAt && (
                          <button
                            type="button"
                            disabled={finalizingId === item.id}
                            onClick={() => handleFinalize(item.id)}
                            style={{
                              padding: '0.35rem 0.75rem',
                              backgroundColor: '#0d9488',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '0.775rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {finalizingId === item.id ? 'Signing...' : 'Finalize & Lock'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Modal */}
      {viewingTest && (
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
              maxWidth: '560px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
              overflow: 'hidden',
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
                  Laboratory Findings Summary
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  {viewingTest.testName} • {viewingTest.patientName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingTest(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#64748b', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                  Quantitative Results
                </div>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', lineHeight: 1.5 }}>
                  {viewingTest.resultSummary || 'N/A'}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    Reference Limits
                  </div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#334155', marginTop: '0.25rem' }}>
                    {viewingTest.normalRange || 'Standard Physiological Range'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    Diagnostic Flag
                  </div>
                  <div style={{ marginTop: '0.25rem' }}>
                    {viewingTest.isAbnormal ? (
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#b91c1c' }}>
                        CRITICAL ABNORMAL
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', backgroundColor: '#f0fdf4', color: '#15803d' }}>
                        NORMAL LIMITS
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                  Technician & Instrument Notes
                </div>
                <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '0.25rem', lineHeight: 1.4 }}>
                  {viewingTest.technicianNotes || 'Automated calibrated testing performed in accordance with CLIA standards.'}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setViewingTest(null)}
                  style={{
                    padding: '0.55rem 1.25rem',
                    backgroundColor: '#0f172a',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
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

export default CompletedTestsPage;

