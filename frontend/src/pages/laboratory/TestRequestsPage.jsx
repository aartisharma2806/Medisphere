import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import laboratoryService from '../../services/laboratoryService';

export const TestRequestsPage = () => {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState(initialSearch);
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedPriority, setSelectedPriority] = useState('ALL');

  // New Order Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [orderPatients, setOrderPatients] = useState([]);
  const [orderDoctors, setOrderDoctors] = useState([]);
  const [newOrderForm, setNewOrderForm] = useState({
    patientId: '',
    doctorId: '',
    testName: 'Complete Blood Count (CBC)',
    category: 'Hematology',
    priority: 'ROUTINE',
    specimenType: 'Blood (EDTA / Lavender Top)',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Quick Collect Modal
  const [collectOrder, setCollectOrder] = useState(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [submittingCollect, setSubmittingCollect] = useState(false);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, patientsList, doctorsList] = await Promise.all([
        laboratoryService.getTestRequests({
          status: selectedStatus,
          category: selectedCategory,
          search,
        }),
        laboratoryService.getOrderablePatients().catch(() => []),
        laboratoryService.getOrderableDoctors().catch(() => []),
      ]);
      setRequests(data || []);
      setOrderPatients(patientsList || []);
      setOrderDoctors(doctorsList || []);
    } catch (err) {
      console.error('Failed to load test requests:', err);
      setError('Unable to load test requests. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, [selectedStatus, selectedCategory, search]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (!newOrderForm.patientId) {
      alert('Please select a patient.');
      return;
    }
    if (!newOrderForm.doctorId) {
      alert('Please select an ordering doctor.');
      return;
    }
    setSubmitting(true);
    try {
      await laboratoryService.createTestRequest({
        patientId: newOrderForm.patientId,
        doctorId: newOrderForm.doctorId,
        testName: newOrderForm.testName,
        category: newOrderForm.category,
        priority: newOrderForm.priority,
        specimenType: newOrderForm.specimenType,
        notes: newOrderForm.notes,
      });
      setModalOpen(false);
      setNewOrderForm({
        patientId: '',
        doctorId: '',
        testName: 'Complete Blood Count (CBC)',
        category: 'Hematology',
        priority: 'ROUTINE',
        specimenType: 'Blood (EDTA / Lavender Top)',
        notes: '',
      });
      fetchRequests();
    } catch (err) {
      console.error('Failed to submit order:', err);
      alert(err?.response?.data?.message || 'Error creating order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCollectSubmit = async (e) => {
    e.preventDefault();
    if (!barcodeInput.trim()) {
      alert('Please enter or scan a specimen barcode.');
      return;
    }
    setSubmittingCollect(true);
    try {
      await laboratoryService.collectSample(collectOrder.id, {
        sampleBarcode: barcodeInput.trim(),
        specimenType: collectOrder.specimenType || 'Blood (EDTA / Lavender Top)',
        collectedBy: 'Lab Phlebotomist',
      });
      setCollectOrder(null);
      fetchRequests();
    } catch (err) {
      console.error('Failed to collect sample:', err);
      alert(err?.response?.data?.message || 'Error saving collection.');
    } finally {
      setSubmittingCollect(false);
    }
  };

  const filteredRequests = requests.filter((r) => {
    if (selectedPriority !== 'ALL' && r.priority !== selectedPriority) return false;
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

  const getStatusBadgeStyle = (status) => {
    switch (status?.toUpperCase()) {
      case 'IN_PROGRESS':
        return { bg: '#eff6ff', color: '#1d4ed8' };
      case 'COMPLETED':
        return { bg: '#f0fdf4', color: '#15803d' };
      case 'ORDERED':
      case 'PENDING':
        return { bg: '#fefce8', color: '#a16207' };
      default:
        return { bg: '#f8fafc', color: '#475569' };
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
      {/* Page Title & Header Actions */}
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
            Diagnostic Test Requests
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Manage incoming physician lab orders, filter priority investigations, and initiate intake workflows.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.55rem 1rem',
            backgroundColor: '#0d9488',
            color: '#ffffff',
            border: 'none',
            borderRadius: '8px',
            fontSize: '0.875rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(13, 148, 136, 0.2)',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>Create Test Request</span>
        </button>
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
        {/* Search */}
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
            placeholder="Search by test, patient name, doctor, or code..."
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

        {/* Filters */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          {/* Status Select */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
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
            <option value="ALL">All Statuses</option>
            <option value="ORDERED">Ordered / Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>

          {/* Category Select */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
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
            <option value="ALL">All Categories</option>
            <option value="Hematology">Hematology</option>
            <option value="Biochemistry">Biochemistry</option>
            <option value="Microbiology">Microbiology</option>
            <option value="Pathology">Pathology</option>
            <option value="Immunology">Immunology</option>
          </select>

          {/* Priority Select */}
          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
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
            <option value="ALL">All Priorities</option>
            <option value="STAT">STAT Only</option>
            <option value="URGENT">Urgent</option>
            <option value="ROUTINE">Routine</option>
          </select>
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
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Test Order & Specimen</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Patient</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Ordering Doctor</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Priority</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600 }}>Ordered Timestamp</th>
                <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading diagnostic test orders...
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748b' }}>
                    No diagnostic test requests found matching the current criteria.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => {
                  const prioStyle = getPriorityBadgeStyle(req.priority);
                  const statusStyle = getStatusBadgeStyle(req.status);

                  return (
                    <tr
                      key={req.id}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background-color 0.1s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{req.testName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', gap: '0.5rem', marginTop: '0.15rem' }}>
                          <span>{req.category || 'Clinical'}</span>
                          <span>•</span>
                          <span>{req.specimenType || 'Specimen'}</span>
                        </div>
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{req.patientName || `Patient #${req.patientId}`}</div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{req.patientCode || 'PAT-000'}</div>
                      </td>

                      <td style={{ padding: '1rem 1.25rem', color: '#334155', fontWeight: 500 }}>
                        {req.doctorName || 'Attending Physician'}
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
                          {req.priority || 'ROUTINE'}
                        </span>
                      </td>

                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '3px 8px',
                            borderRadius: '4px',
                            backgroundColor: statusStyle.bg,
                            color: statusStyle.color,
                          }}
                        >
                          {req.status}
                        </span>
                      </td>

                      <td style={{ padding: '1rem 1.25rem', color: '#64748b', fontSize: '0.8rem' }}>
                        {formatDateTime(req.orderedAt)}
                      </td>

                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                        {req.sampleStatus !== 'COLLECTED' ? (
                          <button
                            type="button"
                            onClick={() => {
                              const autoBarcode = `MED-LAB-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
                              setCollectOrder(req);
                              setBarcodeInput(req.sampleBarcode || autoBarcode);
                            }}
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
                            Collect Specimen
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: '#15803d', fontWeight: 600 }}>
                            Specimen Logged
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Order Modal */}
      {modalOpen && (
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
              maxWidth: '540px',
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
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                New Diagnostic Test Order
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#64748b', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOrder} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Patient *
                </label>
                <select
                  required
                  value={newOrderForm.patientId}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, patientId: e.target.value })}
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
                  <option value="">Select patient...</option>
                  {orderPatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.patientCode})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Diagnostic Investigation *
                  </label>
                  <select
                    value={newOrderForm.testName}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, testName: e.target.value })}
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
                    <option value="Complete Blood Count (CBC)">Complete Blood Count (CBC)</option>
                    <option value="Comprehensive Metabolic Panel (CMP)">Comprehensive Metabolic Panel (CMP)</option>
                    <option value="Lipid Profile with Atherogenic Ratios">Lipid Profile</option>
                    <option value="Hemoglobin A1c (HbA1c)">Hemoglobin A1c (HbA1c)</option>
                    <option value="Thyroid Stimulating Hormone (TSH)">Thyroid Stimulating Hormone</option>
                    <option value="Routine Urinalysis with Microscopy">Urinalysis with Microscopy</option>
                    <option value="Coagulation PT / INR Panel">Coagulation PT / INR Panel</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Priority
                  </label>
                  <select
                    value={newOrderForm.priority}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, priority: e.target.value })}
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
                    <option value="ROUTINE">Routine</option>
                    <option value="URGENT">Urgent</option>
                    <option value="STAT">STAT</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Ordering Physician *
                </label>
                <select
                  required
                  value={newOrderForm.doctorId}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, doctorId: e.target.value })}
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
                  <option value="">Select ordering physician...</option>
                  {orderDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName}{d.specialization ? ` (${d.specialization})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Clinical Notes
                </label>
                <textarea
                  rows="2"
                  value={newOrderForm.notes}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, notes: e.target.value })}
                  placeholder="Optional clinical indication or preparation notes..."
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
                  onClick={() => setModalOpen(false)}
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
                  disabled={submitting}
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
                  {submitting ? 'Creating...' : 'Submit Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Collect Barcode Modal */}
      {collectOrder && (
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
              maxWidth: '480px',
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
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                Collect Specimen
              </h3>
              <button
                type="button"
                onClick={() => setCollectOrder(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#64748b', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCollectSubmit} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.825rem', color: '#64748b' }}>Patient:</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>{collectOrder.patientName}</div>
                <div style={{ fontSize: '0.825rem', color: '#0d9488', marginTop: '0.2rem' }}>{collectOrder.testName}</div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Specimen Barcode *
                </label>
                <input
                  type="text"
                  required
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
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

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setCollectOrder(null)}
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
                  {submittingCollect ? 'Recording...' : 'Confirm Intake'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TestRequestsPage;

