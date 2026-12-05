import React, { useState, useEffect, useCallback } from 'react';
import laboratoryService from '../../services/laboratoryService';

export const SampleCollectionPage = () => {
  const [samples, setSamples] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Collect Modal
  const [collectTarget, setCollectTarget] = useState(null);
  const [collectForm, setCollectForm] = useState({
    sampleBarcode: '',
    specimenType: 'Blood (EDTA / Lavender Top)',
    notes: 'Venipuncture successful; no hemolysis observed.',
    collectedBy: 'Phlebotomist',
  });
  const [submittingCollect, setSubmittingCollect] = useState(false);

  // Reject Modal
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectForm, setRejectForm] = useState({
    reason: 'INSUFFICIENT_VOLUME',
    notes: 'Specimen quantity is insufficient for complete hematological panel. Recollection required.',
  });
  const [submittingReject, setSubmittingReject] = useState(false);

  const fetchCollectionQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await laboratoryService.getTestRequests({
        status: 'ORDERED',
        search,
      });
      // Filter out those already collected
      const pending = (data || []).filter((item) => item.sampleStatus !== 'COLLECTED');
      setSamples(pending);
    } catch (err) {
      console.error('Failed to load sample collection queue:', err);
      setError('Unable to load collection queue. Please check connectivity.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchCollectionQueue();
  }, [fetchCollectionQueue]);

  const handleOpenCollectModal = (sample) => {
    const generatedBarcode = `MED-LAB-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    setCollectTarget(sample);
    setCollectForm({
      sampleBarcode: sample.sampleBarcode || generatedBarcode,
      specimenType: sample.specimenType || 'Blood (EDTA / Lavender Top)',
      notes: 'Sample integrity verified; optimal container.',
      collectedBy: 'Phlebotomist',
    });
  };

  const handleCollectSubmit = async (e) => {
    e.preventDefault();
    if (!collectForm.sampleBarcode.trim()) {
      alert('Sample barcode is required.');
      return;
    }
    setSubmittingCollect(true);
    try {
      await laboratoryService.collectSample(collectTarget.id, collectForm);
      setCollectTarget(null);
      await fetchCollectionQueue();
    } catch (err) {
      console.error('Failed to collect sample:', err);
      alert('Error recording collection.');
    } finally {
      setSubmittingCollect(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReject(true);
    try {
      await laboratoryService.rejectSample(rejectTarget.id, rejectForm);
      setRejectTarget(null);
      await fetchCollectionQueue();
    } catch (err) {
      console.error('Failed to reject sample:', err);
      alert('Error recording rejection.');
    } finally {
      setSubmittingReject(false);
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
            Phlebotomy & Specimen Intake
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Collect biological specimens, generate barcoded tracking labels, and log specimen integrity.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            style={{
              padding: '0.4rem 0.85rem',
              backgroundColor: '#fffbeb',
              color: '#b45309',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 700,
              border: '1px solid #fde68a',
            }}
          >
            {samples.length} Specimen(s) Awaiting Intake
          </span>
        </div>
      </div>

      {/* Search Input */}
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
            placeholder="Search specimen queue by patient name, test, or code..."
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

      {/* Main Table */}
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
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Patient Demographics</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Test Ordered</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Specimen Container</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Priority</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Ordering Doctor</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Collection Status</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading pending specimen collection queue...
                  </td>
                </tr>
              ) : samples.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748b' }}>
                    No specimens currently awaiting phlebotomy intake.
                  </td>
                </tr>
              ) : (
                samples.map((item) => {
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
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.patientName || `ID #${item.patientId}`}</div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{item.patientCode || 'PAT-000'}</div>
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{item.testName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{item.category || 'General'}</div>
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            backgroundColor: '#f1f5f9',
                            color: '#334155',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          {item.specimenType || 'Venous Blood'}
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

                      <td style={{ padding: '1rem 1.25rem', color: '#475569' }}>
                        {item.doctorName || 'Attending Physician'}
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '4px',
                            backgroundColor: '#fffbeb',
                            color: '#b45309',
                          }}
                        >
                          AWAITING INTAKE
                        </span>
                      </td>

                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenCollectModal(item)}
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
                            Collect
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectTarget(item)}
                            style={{
                              padding: '0.35rem 0.65rem',
                              backgroundColor: '#ffffff',
                              color: '#b91c1c',
                              border: '1px solid #fecaca',
                              borderRadius: '6px',
                              fontSize: '0.775rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collect Modal */}
      {collectTarget && (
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
              maxWidth: '500px',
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
                  Confirm Specimen Collection
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  {collectTarget.testName} • {collectTarget.patientName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCollectTarget(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#64748b', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCollectSubmit} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Specimen Tracking Barcode *
                </label>
                <input
                  type="text"
                  required
                  value={collectForm.sampleBarcode}
                  onChange={(e) => setCollectForm({ ...collectForm, sampleBarcode: e.target.value })}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    fontFamily: 'monospace',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Specimen Type *
                </label>
                <input
                  type="text"
                  required
                  value={collectForm.specimenType}
                  onChange={(e) => setCollectForm({ ...collectForm, specimenType: e.target.value })}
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

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Collection Notes
                </label>
                <textarea
                  rows="2"
                  value={collectForm.notes}
                  onChange={(e) => setCollectForm({ ...collectForm, notes: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setCollectTarget(null)}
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
                  disabled={submittingCollect}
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
                  {submittingCollect ? 'Processing...' : 'Verify Intake'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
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
              maxWidth: '500px',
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
                backgroundColor: '#fef2f2',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#991b1b' }}>
                  Reject Specimen
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#b91c1c' }}>
                  {rejectTarget.testName} • {rejectTarget.patientName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#b91c1c', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRejectSubmit} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Rejection Reason *
                </label>
                <select
                  value={rejectForm.reason}
                  onChange={(e) => setRejectForm({ ...rejectForm, reason: e.target.value })}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <option value="INSUFFICIENT_VOLUME">Insufficient Volume (QNS)</option>
                  <option value="HEMOLYZED">Severe Hemolysis</option>
                  <option value="CLOTTED_SPECIMEN">Clotted Specimen (EDTA tube)</option>
                  <option value="INCORRECT_CONTAINER">Incorrect Collection Tube / Container</option>
                  <option value="UNLABELED_OR_MISLABELED">Mislabeled or Unlabeled Tube</option>
                  <option value="SPECIMEN_LEAKAGE">Container Leakage or Contamination</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Clinical Notification / Rejection Notes
                </label>
                <textarea
                  rows="3"
                  value={rejectForm.notes}
                  onChange={(e) => setRejectForm({ ...rejectForm, notes: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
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
                  disabled={submittingReject}
                  style={{
                    padding: '0.55rem 1.25rem',
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {submittingReject ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SampleCollectionPage;

