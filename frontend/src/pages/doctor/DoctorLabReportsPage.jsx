import React, { useState, useEffect, useCallback } from 'react';
import doctorService from '../../services/doctorService';

export const DoctorLabReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');

  // Selected report for inspection modal
  const [selectedReport, setSelectedReport] = useState(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await doctorService.getLabReports({ search, status });
      setReports(data || []);
    } catch (err) {
      console.error('Failed to load lab reports:', err);
      setError('Could not retrieve laboratory diagnostic reports.');
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Page Header */}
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
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Laboratory & Diagnostic Reports
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Review specimen pathology, blood biochemistry, radiology, and diagnostic findings. (Read-Only)
          </p>
        </div>

        <button
          type="button"
          onClick={fetchReports}
          style={{
            padding: '0.45rem 0.85rem',
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: '#475569',
            cursor: 'pointer',
          }}
        >
          Refresh Reports
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          padding: '1rem 1.25rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <div style={{ flex: 1, minWidth: '220px', position: 'relative' }}>
          <input
            type="text"
            placeholder="Search by test name, patient name, or patient ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="ORDERED">Ordered</option>
            <option value="IN_ANALYSIS">In Analysis</option>
          </select>
        </div>

        {(search || status !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatus('ALL');
            }}
            style={{
              padding: '0.45rem 0.75rem',
              background: 'none',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '0.8rem',
              color: '#64748b',
              cursor: 'pointer',
            }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Reports Table */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          overflow: 'hidden',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '0.85rem 1.25rem' }}>Test Name</th>
                <th style={{ padding: '0.85rem 1rem' }}>Patient Name</th>
                <th style={{ padding: '0.85rem 1rem' }}>Category / Specimen</th>
                <th style={{ padding: '0.85rem 1rem' }}>Ordered Date</th>
                <th style={{ padding: '0.85rem 1rem' }}>Status</th>
                <th style={{ padding: '0.85rem 1rem' }}>Result Summary</th>
                <th style={{ padding: '0.85rem 1.25rem', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading diagnostic reports...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#dc2626' }}>
                    {error}
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: '#64748b' }}>
                    No diagnostic laboratory reports found.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr
                    key={r.id}
                    style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.1s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
                  >
                    <td style={{ padding: '1rem 1.25rem', fontWeight: 700, color: '#0f172a' }}>
                      {r.testName}
                    </td>

                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{r.patientName}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{r.patientCode}</div>
                    </td>

                    <td style={{ padding: '1rem', color: '#475569' }}>
                      <div>{r.category || 'General Diagnostic'}</div>
                      {r.specimenType && <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Specimen: {r.specimenType}</div>}
                    </td>

                    <td style={{ padding: '1rem', color: '#64748b' }}>
                      {new Date(r.orderedAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>

                    <td style={{ padding: '1rem' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          backgroundColor: r.status === 'COMPLETED' ? '#f0fdf4' : '#fffbeb',
                          color: r.status === 'COMPLETED' ? '#15803d' : '#b45309',
                          border: r.status === 'COMPLETED' ? '1px solid #bbf7d0' : '1px solid #fef08a',
                        }}
                      >
                        {r.status}
                      </span>
                    </td>

                    <td style={{ padding: '1rem', color: '#0d9488', fontWeight: 600, maxWidth: '220px' }}>
                      {r.resultSummary || <span style={{ color: '#94a3b8', fontStyle: 'italic', fontWeight: 400 }}>Pending analysis</span>}
                    </td>

                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedReport(r)}
                        style={{
                          padding: '0.35rem 0.75rem',
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        View Results
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Lab Report Modal */}
      {selectedReport && (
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
            padding: '1rem',
          }}
        >
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', maxWidth: '540px', width: '100%', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Diagnostic Report Details
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  {selectedReport.testName} • {selectedReport.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '1.25rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
              <div><strong>Patient:</strong> {selectedReport.patientName} ({selectedReport.patientCode})</div>
              <div><strong>Specimen:</strong> {selectedReport.specimenType || 'Blood / Serum'}</div>
              <div><strong>Ordered Date:</strong> {new Date(selectedReport.orderedAt).toLocaleString()}</div>
              <div><strong>Status:</strong> {selectedReport.status}</div>

              <div style={{ padding: '0.85rem', backgroundColor: '#f0fdfa', borderRadius: '8px', border: '1px solid #ccfbf1', marginTop: '0.5rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0f766e', textTransform: 'uppercase' }}>Clinical Result Summary</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.25rem' }}>
                  {selectedReport.resultSummary || 'Awaiting lab technician verification'}
                </div>
                {selectedReport.normalRange && (
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
                    Reference Range: {selectedReport.normalRange}
                  </div>
                )}
              </div>

              {selectedReport.notes && (
                <div style={{ marginTop: '0.5rem' }}>
                  <strong>Laboratory Technician Notes:</strong>
                  <div style={{ color: '#475569', marginTop: '0.2rem' }}>{selectedReport.notes}</div>
                </div>
              )}
            </div>

            <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                style={{ padding: '0.45rem 1rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorLabReportsPage;

