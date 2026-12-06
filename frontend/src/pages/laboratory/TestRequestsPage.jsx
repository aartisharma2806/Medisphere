import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import laboratoryService from '../../services/laboratoryService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { DocumentIcon, PlusIcon, SearchIcon } from '../../components/common/Icons';
import { formatDateTime } from '../../utils/formatters';

const LAB_TEST_PRESETS = [
  { name: 'Complete Blood Count (CBC)', category: 'Hematology', specimen: 'Blood (EDTA / Lavender Top)' },
  { name: 'Comprehensive Metabolic Panel (CMP)', category: 'Biochemistry', specimen: 'Blood (SST / Gold Top)' },
  { name: 'Lipid Profile with Atherogenic Ratios', category: 'Biochemistry', specimen: 'Blood (SST / Gold Top)' },
  { name: 'Hemoglobin A1c (HbA1c)', category: 'Hematology', specimen: 'Blood (EDTA / Lavender Top)' },
  { name: 'Thyroid Stimulating Hormone (TSH)', category: 'Immunology', specimen: 'Blood (SST / Gold Top)' },
  { name: 'Routine Urinalysis with Microscopy', category: 'Urinalysis', specimen: 'Urine (Clean Catch Container)' },
  { name: 'Coagulation PT / INR Panel', category: 'Hematology', specimen: 'Blood (Sodium Citrate / Light Blue)' },
];

export const TestRequestsPage = () => {
  const { user, profile } = useAuth();
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';

  const staffName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ''}`.trim()
    : user?.email || 'Lab Phlebotomist';

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [search, setSearch] = useState(urlSearch);
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedPriority, setSelectedPriority] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [orderPatients, setOrderPatients] = useState([]);
  const [orderDoctors, setOrderDoctors] = useState([]);
  const [newOrderForm, setNewOrderForm] = useState({
    patientId: '',
    doctorId: '',
    testName: LAB_TEST_PRESETS[0].name,
    category: LAB_TEST_PRESETS[0].category,
    priority: 'ROUTINE',
    specimenType: LAB_TEST_PRESETS[0].specimen,
    notes: '',
  });
  const [orderError, setOrderError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [collectOrder, setCollectOrder] = useState(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [collectError, setCollectError] = useState('');
  const [submittingCollect, setSubmittingCollect] = useState(false);

  useEffect(() => {
    setSearch(urlSearch);
  }, [urlSearch]);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, patientsList, doctorsList] = await Promise.all([
        laboratoryService.getTestRequests({
          status: selectedStatus,
          category: selectedCategory,
          search: search.trim(),
        }),
        laboratoryService.getOrderablePatients().catch(() => []),
        laboratoryService.getOrderableDoctors().catch(() => []),
      ]);
      setRequests(Array.isArray(data) ? data : []);
      setOrderPatients(Array.isArray(patientsList) ? patientsList : []);
      setOrderDoctors(Array.isArray(doctorsList) ? doctorsList : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load laboratory test requests.');
    } finally {
      setLoading(false);
    }
  }, [selectedStatus, selectedCategory, search]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const filteredRequests = useMemo(() => {
    if (selectedPriority === 'ALL') return requests;
    return requests.filter((r) => (r.priority || 'ROUTINE').toUpperCase() === selectedPriority);
  }, [requests, selectedPriority]);

  const handleSelectPresetTest = (name) => {
    const preset = LAB_TEST_PRESETS.find((t) => t.name === name);
    setNewOrderForm((prev) => ({
      ...prev,
      testName: name,
      category: preset?.category || prev.category,
      specimenType: preset?.specimen || prev.specimenType,
    }));
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setOrderError('');
    if (!newOrderForm.patientId) {
      setOrderError('Please select a patient.');
      return;
    }
    if (!newOrderForm.doctorId) {
      setOrderError('Please select an ordering doctor.');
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
        testName: LAB_TEST_PRESETS[0].name,
        category: LAB_TEST_PRESETS[0].category,
        priority: 'ROUTINE',
        specimenType: LAB_TEST_PRESETS[0].specimen,
        notes: '',
      });
      setToast({
        type: 'success',
        title: 'Test Order Logged',
        message: 'New diagnostic test order added to intake queue.',
      });
      fetchRequests();
    } catch (err) {
      setOrderError(err?.response?.data?.message || 'Unable to create test request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCollectSubmit = async (e) => {
    e.preventDefault();
    setCollectError('');
    if (!barcodeInput.trim()) {
      setCollectError('Please enter or scan a specimen barcode.');
      return;
    }
    setSubmittingCollect(true);
    try {
      await laboratoryService.collectSample(collectOrder.id, {
        sampleBarcode: barcodeInput.trim(),
        specimenType: collectOrder.specimenType || 'Venous Blood',
        notes: 'Sample barcoded at intake counter',
        collectedBy: staffName,
      });
      setToast({
        type: 'success',
        title: 'Specimen Logged',
        message: `Barcode ${barcodeInput.trim()} linked to ${collectOrder.testName}.`,
      });
      setCollectOrder(null);
      fetchRequests();
    } catch (err) {
      setCollectError(err?.response?.data?.message || 'Error recording specimen collection.');
    } finally {
      setSubmittingCollect(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Diagnostic Test Requests"
        subtitle="Manage incoming laboratory orders, priority levels, and specimen barcoding."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setOrderError('');
              setModalOpen(true);
            }}
          >
            <PlusIcon size={15} />
            Create Test Order
          </Button>
        }
      />

      {toast && (
        <div style={{ marginBottom: '1.25rem' }}>
          <ToastBanner
            type={toast.type}
            title={toast.title}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      {/* Filter Bar */}
      <Card style={{ marginBottom: '1.25rem' }}>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div className="filter-group" style={{ flex: '1 1 240px' }}>
            <label htmlFor="req-search" className="form-label" style={{ marginBottom: '0.35rem' }}>Search Orders</label>
            <div style={{ position: 'relative' }}>
              <SearchIcon
                size={15}
                style={{
                  position: 'absolute',
                  left: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                id="req-search"
                type="text"
                className="form-input"
                placeholder="Patient name, test name, or order notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
              />
            </div>
          </div>

          <div className="filter-group" style={{ minWidth: '155px' }}>
            <label htmlFor="req-status" className="form-label" style={{ marginBottom: '0.35rem' }}>Status</label>
            <select
              id="req-status"
              className="form-select"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="ORDERED">Ordered</option>
              <option value="SAMPLE_COLLECTED">Sample Collected</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="filter-group" style={{ minWidth: '155px' }}>
            <label htmlFor="req-cat" className="form-label" style={{ marginBottom: '0.35rem' }}>Category</label>
            <select
              id="req-cat"
              className="form-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="ALL">All Categories</option>
              <option value="Hematology">Hematology</option>
              <option value="Biochemistry">Biochemistry</option>
              <option value="Microbiology">Microbiology</option>
              <option value="Immunology">Immunology</option>
              <option value="Urinalysis">Urinalysis</option>
              <option value="Pathology">Pathology</option>
            </select>
          </div>

          <div className="filter-group" style={{ minWidth: '140px' }}>
            <label htmlFor="req-prio" className="form-label" style={{ marginBottom: '0.35rem' }}>Priority</label>
            <select
              id="req-prio"
              className="form-select"
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
            >
              <option value="ALL">All Priorities</option>
              <option value="STAT">STAT</option>
              <option value="URGENT">Urgent</option>
              <option value="ROUTINE">Routine</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Orders Table */}
      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={6} cols={6} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={fetchRequests} />
          </div>
        ) : filteredRequests.length === 0 ? (
          <EmptyState
            icon={<DocumentIcon size={26} />}
            title="No matching test requests"
            description="No laboratory test orders match the selected filters."
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Test & Category</th>
                  <th>Patient</th>
                  <th>Ordering Physician</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Ordered</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{req.testName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {req.category || 'Clinical'} • {req.specimenType || 'Specimen'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{req.patientName || `Patient #${req.patientId}`}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{req.patientCode || 'PAT-REC'}</div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                      {req.doctorName || 'Attending Physician'}
                    </td>
                    <td>
                      <StatusBadge status={req.priority || 'ROUTINE'} />
                    </td>
                    <td>
                      <StatusBadge status={req.status} />
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {formatDateTime(req.orderedAt)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {req.sampleStatus !== 'COLLECTED' && req.status !== 'REJECTED' ? (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            const autoBarcode = `MED-LAB-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
                            setCollectError('');
                            setCollectOrder(req);
                            setBarcodeInput(req.sampleBarcode || autoBarcode);
                          }}
                        >
                          Collect Specimen
                        </Button>
                      ) : (
                        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: req.status === 'REJECTED' ? '#B91C1C' : '#047857' }}>
                          {req.status === 'REJECTED' ? 'Rejected' : 'Specimen Logged'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* New Order Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title="Create Diagnostic Test Order"
        subtitle="Assign a diagnostic assay to an existing hospital patient."
        size="md"
      >
        <form onSubmit={handleCreateOrder}>
          {orderError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {orderError}
            </div>
          )}
          <fieldset disabled={submitting} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="ms-form-grid-2" style={{ marginBottom: '0.85rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Patient *</label>
                <select
                  className="form-select"
                  required
                  value={newOrderForm.patientId}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, patientId: e.target.value })}
                >
                  <option value="">Select patient...</option>
                  {orderPatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.patientCode || `#${p.id}`})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Ordering Physician *</label>
                <select
                  className="form-select"
                  required
                  value={newOrderForm.doctorId}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, doctorId: e.target.value })}
                >
                  <option value="">Select ordering physician...</option>
                  {orderDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName}{d.specialization ? ` (${d.specialization})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="ms-form-grid-2" style={{ marginBottom: '0.85rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Test Panel *</label>
                <select
                  className="form-select"
                  value={newOrderForm.testName}
                  onChange={(e) => handleSelectPresetTest(e.target.value)}
                >
                  {LAB_TEST_PRESETS.map((t) => (
                    <option key={t.name} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={newOrderForm.priority}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, priority: e.target.value })}
                >
                  <option value="ROUTINE">Routine</option>
                  <option value="URGENT">Urgent</option>
                  <option value="STAT">STAT</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Clinical Indication</label>
              <textarea
                rows="2"
                className="form-textarea"
                value={newOrderForm.notes}
                onChange={(e) => setNewOrderForm({ ...newOrderForm, notes: e.target.value })}
                placeholder="Optional clinical notes..."
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting}>Submit Order</Button>
            </div>
          </fieldset>
        </form>
      </Modal>

      {/* Quick Collect Modal */}
      <Modal
        isOpen={Boolean(collectOrder)}
        onClose={() => !submittingCollect && setCollectOrder(null)}
        title={`Collect Specimen: ${collectOrder?.testName || ''}`}
        subtitle={collectOrder?.patientName || ''}
        size="sm"
      >
        <form onSubmit={handleCollectSubmit}>
          {collectError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {collectError}
            </div>
          )}
          <fieldset disabled={submittingCollect} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="form-group">
              <label className="form-label">Specimen Barcode *</label>
              <input
                type="text"
                className="form-input"
                required
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                style={{ fontFamily: 'monospace' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setCollectOrder(null)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm" loading={submittingCollect}>Confirm Intake</Button>
            </div>
          </fieldset>
        </form>
      </Modal>
    </div>
  );
};

export default TestRequestsPage;
