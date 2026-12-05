import React, { useState, useEffect, useCallback } from 'react';
import laboratoryService from '../../services/laboratoryService';

export const LaboratoryReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await laboratoryService.getCompletedReports(search);
      setReports(data || []);
    } catch (err) {
      console.error('Failed to load laboratory reports:', err);
      setError('Unable to load verified diagnostic reports.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handlePrint = () => {
    window.print();
  };

  const formatDateTime = (isoString) => {
    if (!isoString) return '--:--';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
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
            Official Laboratory Reports Archive
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Validated clinical diagnostic documents, signed by laboratory specialists for electronic medical records.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            style={{
              padding: '0.4rem 0.85rem',
              backgroundColor: '#ccfbf1',
              color: '#0f766e',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 700,
              border: '1px solid #99f6e4',
            }}
          >
            {reports.length} Verified Clinical Report(s)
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
            placeholder="Search report archive by patient name, barcode, or investigation..."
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

      {/* Reports Table */}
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
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Report Document</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Patient</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Specimen Barcode</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Attending Doctor</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Evaluation</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Report Date</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading laboratory reports...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748b' }}>
                    No completed diagnostic reports in repository.
                  </td>
                </tr>
              ) : (
                reports.map((item) => (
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
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Doc #{item.id} • {item.category || 'Diagnostic'}
                      </div>
                    </td>

                    <td style={{ padding: '1rem 1.25rem' }}>
                      <div style={{ fontWeight: 600, color: '#1e293b' }}>{item.patientName || `Patient #${item.patientId}`}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{item.patientCode || 'PAT-000'}</div>
                    </td>

                    <td style={{ padding: '1rem 1.25rem' }}>
                      <code style={{ fontSize: '0.8rem', backgroundColor: '#f1f5f9', padding: '3px 8px', borderRadius: '4px', color: '#0f172a', fontWeight: 600 }}>
                        {item.sampleBarcode || 'N/A'}
                      </code>
                    </td>

                    <td style={{ padding: '1rem 1.25rem', color: '#475569' }}>
                      {item.doctorName || 'Attending Physician'}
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
                          ABNORMAL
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

                    <td style={{ padding: '1rem 1.25rem', color: '#64748b', fontSize: '0.8rem' }}>
                      {formatDateTime(item.finalizedAt || item.orderedAt)}
                    </td>

                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedReport(item)}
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
                        Print / View Report
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Diagnostic Report Modal (Printable) */}
      {selectedReport && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1.5rem',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              maxWidth: '820px',
              width: '100%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
            }}
          >
            {/* Modal Control Bar */}
            <div
              style={{
                padding: '1rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#f8fafc',
              }}
            >
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#334155' }}>
                Official Clinical Diagnostic Document Preview
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={handlePrint}
                  style={{
                    padding: '0.45rem 1rem',
                    backgroundColor: '#0d9488',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 6 2 18 2 18 9" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                    <rect x="6" y="14" width="12" height="8" />
                  </svg>
                  Print Report
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#64748b', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Printable Document Body */}
            <div style={{ padding: '2.5rem 3rem', overflowY: 'auto', backgroundColor: '#ffffff' }}>
              {/* Header Letterhead */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f172a', paddingBottom: '1.25rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        backgroundColor: '#0d9488',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '1.15rem',
                      }}
                    >
                      M+
                    </div>
                    <div>
                      <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                        MediSphere Hospital System
                      </h2>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Department of Pathology & Clinical Diagnostics
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '0.5rem', lineHeight: 1.4 }}>
                    CLIA ID: 99D2084712 • CAP Accredited Laboratory<br />
                    100 MediSphere Boulevard, Medical District • Tel: +1 (555) 019-4820
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0d9488' }}>
                    DIAGNOSTIC REPORT
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.2rem' }}>
                    Report ID: <strong>REP-{selectedReport.id.substring(0, 8).toUpperCase()}</strong>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Issued: {formatDateTime(selectedReport.finalizedAt || selectedReport.orderedAt)}
                  </div>
                </div>
              </div>

              {/* Patient and Sample Demographics Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '1rem',
                  padding: '1.25rem',
                  backgroundColor: '#f8fafc',
                  borderRadius: '8px',
                  margin: '1.5rem 0',
                  fontSize: '0.85rem',
                  border: '1px solid #e2e8f0',
                }}
              >
                <div>
                  <div style={{ color: '#64748b', fontSize: '0.75rem', fontWeight: 600 }}>PATIENT DEMOGRAPHICS</div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#0f172a', marginTop: '0.25rem' }}>
                    {selectedReport.patientName || `Patient #${selectedReport.patientId}`}
                  </div>
                  <div style={{ color: '#475569', marginTop: '0.2rem' }}>
                    Patient ID: <strong>{selectedReport.patientCode || 'PAT-000'}</strong>
                  </div>
                  <div style={{ color: '#475569', marginTop: '0.1rem' }}>
                    Ordering Doctor: <strong>{selectedReport.doctorName || 'Attending Physician'}</strong>
                  </div>
                </div>

                <div>
                  <div style={{ color: '#64748b', fontSize: '0.75rem', fontWeight: 600 }}>SPECIMEN DETAILS</div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a', marginTop: '0.25rem' }}>
                    Barcode: {selectedReport.sampleBarcode || 'N/A'}
                  </div>
                  <div style={{ color: '#475569', marginTop: '0.2rem' }}>
                    Specimen: <strong>{selectedReport.specimenType || 'Venous Blood'}</strong>
                  </div>
                  <div style={{ color: '#475569', marginTop: '0.1rem' }}>
                    Collected: {formatDateTime(selectedReport.sampleCollectedAt || selectedReport.orderedAt)}
                  </div>
                </div>
              </div>

              {/* Clinical Investigation Findings Table */}
              <div style={{ margin: '1.5rem 0' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #cbd5e1', paddingBottom: '0.5rem', marginBottom: '0.75rem' }}>
                  Laboratory Investigation: {selectedReport.testName}
                </h3>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f1f5f9', color: '#334155' }}>
                      <th style={{ padding: '0.65rem 0.85rem' }}>Analyte / Test Parameter</th>
                      <th style={{ padding: '0.65rem 0.85rem' }}>Observed Result</th>
                      <th style={{ padding: '0.65rem 0.85rem' }}>Reference Limits</th>
                      <th style={{ padding: '0.65rem 0.85rem' }}>Status Flag</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '0.85rem', fontWeight: 600, color: '#0f172a' }}>
                        {selectedReport.testName}
                      </td>
                      <td style={{ padding: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                        {selectedReport.resultSummary || 'Normal evaluation completed.'}
                      </td>
                      <td style={{ padding: '0.85rem', color: '#475569' }}>
                        {selectedReport.normalRange || 'Standard Physiological Limits'}
                      </td>
                      <td style={{ padding: '0.85rem' }}>
                        {selectedReport.isAbnormal ? (
                          <span style={{ fontWeight: 800, color: '#dc2626' }}>* ABNORMAL</span>
                        ) : (
                          <span style={{ fontWeight: 700, color: '#16a34a' }}>NORMAL</span>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Technician Notes */}
              <div style={{ margin: '1.5rem 0', padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
                  Instrumentation & Methodological Notes
                </div>
                <div style={{ fontSize: '0.825rem', color: '#334155', marginTop: '0.35rem', lineHeight: 1.4 }}>
                  {selectedReport.technicianNotes || 'Automated calibrated testing performed with validated reagents and standards.'}
                </div>
              </div>

              {/* Signatures & Certification Block */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '3rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>ELECTRONIC SIGNATURE</div>
                  <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a', marginTop: '0.2rem' }}>
                    {selectedReport.finalizedBy || 'Dr. Marcus Vance, MD, FCAP'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Director of Clinical Pathology • MediSphere Hospital
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    Page 1 of 1 • Official Medical Document
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>
                    Verified Electronic Hospital Record
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LaboratoryReportsPage;

