import React, { useState, useEffect, useCallback } from 'react';
import laboratoryService from '../../services/laboratoryService';

export const InProgressTestsPage = () => {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Results Modal
  const [activeTest, setActiveTest] = useState(null);
  const [resultForm, setResultForm] = useState({
    resultSummary: '',
    normalRange: 'Standard Physiological Interval',
    isAbnormal: false,
    technicianNotes: 'Analyzed on automated laboratory bench analyzer.',
    finalizeReport: true,
  });
  const [submittingResults, setSubmittingResults] = useState(false);

  const fetchInProgressTests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await laboratoryService.getTestRequests({
        status: 'IN_PROGRESS',
        search,
      });
      setTests(data || []);
    } catch (err) {
      console.error('Failed to load in-progress tests:', err);
      setError('Unable to load active bench tests. Please check connection.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchInProgressTests();
  }, [fetchInProgressTests]);

  const handleOpenResultModal = (test) => {
    setActiveTest(test);
    setResultForm({
      resultSummary: test.resultSummary || '',
      normalRange: test.normalRange || '4.0 - 11.0 x10^9/L',
      isAbnormal: test.isAbnormal || false,
      technicianNotes: test.technicianNotes || 'Bench run completed with calibration standards verified.',
      finalizeReport: true,
    });
  };

  const handleSaveResults = async (e) => {
    e.preventDefault();
    if (!resultForm.resultSummary.trim()) {
      alert('Diagnostic result findings are required.');
      return;
    }
    setSubmittingResults(true);
    try {
      await laboratoryService.recordTestResults(activeTest.id, resultForm);
      setActiveTest(null);
      await fetchInProgressTests();
    } catch (err) {
      console.error('Failed to save test results:', err);
      alert(err?.response?.data?.message || 'Error recording test findings.');
    } finally {
      setSubmittingResults(false);
    }
  };

  const getPriorityBadgeStyle = (priority) => {
    switch (priority?.toUpperCase()) {
      case 'STAT':
        return { bg: '#fee2e2', color: '#dc2626', border: '#fca5a5' };
      case 'URGENT':
        return { bg: '#ffedd5', color: '#c2410c', border: '#fed7aa' };
      default:
        return { bg: '#f1f5f9', color: '#475569', border: '#e2e8f0' };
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
            In-Progress Workbench Analyses
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Diagnostic investigations currently on analyzer benches or undergoing microscopic review.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            style={{
              padding: '0.4rem 0.85rem',
              backgroundColor: '#f3e8ff',
              color: '#7c3aed',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 700,
              border: '1px solid #e9d5ff',
            }}
          >
            {tests.length} Active Assay(s) Under Evaluation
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
            placeholder="Search active bench assays by patient, barcode, or test..."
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
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Specimen Barcode</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Test Ordered</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Patient</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Bench Status</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Priority</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading active workbench assays...
                  </td>
                </tr>
              ) : tests.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748b' }}>
                    No tests currently in progress on analyzer benches. Start an analysis from Pending Tests!
                  </td>
                </tr>
              ) : (
                tests.map((item) => {
                  const prioStyle = getPriorityBadgeStyle(item.priority);

                  return (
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
                        <code style={{ fontSize: '0.8rem', backgroundColor: '#f1f5f9', padding: '3px 8px', borderRadius: '4px', color: '#0f172a', fontWeight: 600 }}>
                          {item.sampleBarcode || 'N/A'}
                        </code>
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.testName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{item.category || 'Bench Analysis'}</div>
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{item.patientName || `Patient #${item.patientId}`}</div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{item.patientCode || 'PAT-000'}</div>
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '4px',
                            backgroundColor: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                          }}
                        >
                          RUNNING ANALYZER
                        </span>
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '4px',
                            backgroundColor: prioStyle.bg,
                            color: prioStyle.color,
                            border: `1px solid ${prioStyle.border}`,
                          }}
                        >
                          {item.priority || 'ROUTINE'}
                        </span>
                      </td>

                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenResultModal(item)}
                          style={{
                            padding: '0.4rem 0.85rem',
                            backgroundColor: '#0d9488',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '0.775rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Record Findings →
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Enter Results Modal */}
      {activeTest && (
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
                  Record Test Results
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  {activeTest.testName} • {activeTest.patientName} (Barcode: {activeTest.sampleBarcode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTest(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#64748b', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveResults} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Assay Findings & Measured Parameters *
                </label>
                <textarea
                  rows="3"
                  required
                  placeholder="e.g. Fasting Blood Glucose: 92 mg/dL. Hemoglobin A1c: 5.4%."
                  value={resultForm.resultSummary}
                  onChange={(e) => setResultForm({ ...resultForm, resultSummary: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Reference Interval
                </label>
                <input
                  type="text"
                  value={resultForm.normalRange}
                  onChange={(e) => setResultForm({ ...resultForm, normalRange: e.target.value })}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: resultForm.isAbnormal ? '#fef2f2' : '#f8fafc',
                  border: resultForm.isAbnormal ? '1px solid #fecaca' : '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
              >
                <input
                  type="checkbox"
                  id="flagAbnormalCheck"
                  checked={resultForm.isAbnormal}
                  onChange={(e) => setResultForm({ ...resultForm, isAbnormal: e.target.checked })}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label htmlFor="flagAbnormalCheck" style={{ fontSize: '0.85rem', fontWeight: 600, color: resultForm.isAbnormal ? '#b91c1c' : '#334155', cursor: 'pointer' }}>
                  Critical Abnormal Finding (Alert attending physician)
                </label>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: resultForm.finalizeReport ? '#f0fdf4' : '#f8fafc',
                  border: resultForm.finalizeReport ? '1px solid #bbf7d0' : '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
              >
                <input
                  type="checkbox"
                  id="finalizeInProgressCheck"
                  checked={resultForm.finalizeReport}
                  onChange={(e) => setResultForm({ ...resultForm, finalizeReport: e.target.checked })}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label
                  htmlFor="finalizeInProgressCheck"
                  style={{ fontSize: '0.85rem', fontWeight: 600, color: resultForm.finalizeReport ? '#166534' : '#334155', cursor: 'pointer' }}
                >
                  Finalize and release verified diagnostic report upon saving
                </label>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Analyzer Instrument & Observation Notes
                </label>
                <input
                  type="text"
                  value={resultForm.technicianNotes}
                  onChange={(e) => setResultForm({ ...resultForm, technicianNotes: e.target.value })}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setActiveTest(null)}
                  style={{
                    padding: '0.55rem 1rem',
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    color: '#475569',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingResults}
                  style={{
                    padding: '0.55rem 1.25rem',
                    backgroundColor: '#0d9488',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {submittingResults
                    ? 'Recording...'
                    : resultForm.finalizeReport
                      ? 'Save & Finalize Report'
                      : 'Save Draft Findings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InProgressTestsPage;

