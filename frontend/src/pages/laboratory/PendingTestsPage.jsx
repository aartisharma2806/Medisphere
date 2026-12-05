import React, { useState, useEffect, useCallback } from 'react';
import laboratoryService from '../../services/laboratoryService';

export const PendingTestsPage = () => {
  const [pendingTests, setPendingTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [processingId, setProcessingId] = useState(null);

  const fetchPendingTests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await laboratoryService.getTestRequests({
        status: 'SAMPLE_COLLECTED',
        search,
      });
      // Include only tests whose specimen collection succeeded and bench analysis hasn't started
      const collected = (data || []).filter(
        (t) => t.sampleStatus === 'COLLECTED' && t.status === 'SAMPLE_COLLECTED'
      );
      setPendingTests(collected);
    } catch (err) {
      console.error('Failed to load pending bench tests:', err);
      setError('Unable to load pending tests. Please verify network connection.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchPendingTests();
  }, [fetchPendingTests]);

  const handleStartAnalysis = async (testId) => {
    setProcessingId(testId);
    try {
      await laboratoryService.startAnalysis(testId);
      await fetchPendingTests();
    } catch (err) {
      console.error('Failed to start analysis:', err);
      alert('Error transferring test to bench analysis.');
    } finally {
      setProcessingId(null);
    }
  };

  const filtered = pendingTests.filter((t) => {
    if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
    return true;
  });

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

  const formatDateTime = (isoString) => {
    if (!isoString) return '--:--';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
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
            Pending Tests Processing Queue
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Specimens logged and verified ready for bench analyzers, automated assays, or microscopic evaluation.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            style={{
              padding: '0.4rem 0.85rem',
              backgroundColor: '#eff6ff',
              color: '#1d4ed8',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 700,
              border: '1px solid #bfdbfe',
            }}
          >
            {pendingTests.length} Sample(s) Ready for Analyzer
          </span>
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
            placeholder="Search by barcode, patient, or test..."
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
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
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
          <option value="ALL">All Diagnostic Categories</option>
          <option value="Hematology">Hematology</option>
          <option value="Biochemistry">Biochemistry</option>
          <option value="Microbiology">Microbiology</option>
          <option value="Immunology">Immunology</option>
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
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Specimen Barcode</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Test Ordered</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Patient</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Collected At</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Priority</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Intake Technician</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading pending tests...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748b' }}>
                    No collected specimens currently awaiting bench processing.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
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
                          {item.sampleBarcode || 'MED-LAB-UNLABELLED'}
                        </code>
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.testName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{item.category || 'Clinical'}</div>
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{item.patientName || `Patient #${item.patientId}`}</div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{item.patientCode || 'PAT-000'}</div>
                      </td>

                      <td style={{ padding: '1rem 1.25rem', color: '#64748b', fontSize: '0.8rem' }}>
                        {formatDateTime(item.sampleCollectedAt || item.orderedAt)}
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
                        {item.sampleCollectedBy || 'Phlebotomy Desk'}
                      </td>

                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          disabled={processingId === item.id}
                          onClick={() => handleStartAnalysis(item.id)}
                          style={{
                            padding: '0.4rem 0.85rem',
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '0.775rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {processingId === item.id ? 'Transferring...' : 'Start Analysis →'}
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
    </div>
  );
};

export default PendingTestsPage;

