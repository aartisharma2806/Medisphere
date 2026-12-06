import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import laboratoryService from '../../services/laboratoryService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { HorizontalBreakdownChart } from '../../components/common/DataChart';
import {
  DocumentIcon,
  FlaskIcon,
  ActivityIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  PlusIcon,
  RefreshIcon,
} from '../../components/common/Icons';
import { formatDateTime } from '../../utils/formatters';

const SPECIMEN_CONTAINER_OPTIONS = [
  'Blood (EDTA / Lavender Top)',
  'Blood (SST / Gold Top)',
  'Blood (Sodium Citrate / Light Blue)',
  'Urine (Clean Catch Container)',
  'Nasopharyngeal Swab',
  'Tissue Biopsy / Formalin',
  'Cerebrospinal Fluid (Sterile Tube)',
];

const LAB_TEST_PRESETS = [
  { name: 'Complete Blood Count (CBC)', category: 'Hematology', specimen: 'Blood (EDTA / Lavender Top)' },
  { name: 'Comprehensive Metabolic Panel (CMP)', category: 'Biochemistry', specimen: 'Blood (SST / Gold Top)' },
  { name: 'Lipid Profile with Atherogenic Ratios', category: 'Biochemistry', specimen: 'Blood (SST / Gold Top)' },
  { name: 'Hemoglobin A1c (HbA1c)', category: 'Hematology', specimen: 'Blood (EDTA / Lavender Top)' },
  { name: 'Thyroid Stimulating Hormone (TSH)', category: 'Immunology', specimen: 'Blood (SST / Gold Top)' },
  { name: 'Routine Urinalysis with Microscopy', category: 'Urinalysis', specimen: 'Urine (Clean Catch Container)' },
  { name: 'Coagulation PT / INR Panel', category: 'Hematology', specimen: 'Blood (Sodium Citrate / Light Blue)' },
  { name: 'Serum Troponin-I (High Sensitivity)', category: 'Biochemistry', specimen: 'Blood (SST / Gold Top)' },
];

export const LaboratoryDashboard = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [data, setData] = useState(null);

  const staffName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ''}`.trim()
    : user?.user_metadata?.first_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
      : 'Diagnostic Specialist';

  // Quick Collect Modal
  const [collectModalOrder, setCollectModalOrder] = useState(null);
  const [collectionForm, setCollectionForm] = useState({
    sampleBarcode: '',
    specimenType: SPECIMEN_CONTAINER_OPTIONS[0],
    notes: 'Venipuncture performed without complication.',
    collectedBy: '',
  });
  const [collectError, setCollectError] = useState('');
  const [submittingCollection, setSubmittingCollection] = useState(false);

  // Quick New Test Order Modal
  const [newOrderModalOpen, setNewOrderModalOpen] = useState(false);
  const [orderPatients, setOrderPatients] = useState([]);
  const [orderDoctors, setOrderDoctors] = useState([]);
  const [newOrderForm, setNewOrderForm] = useState({
    patientId: '',
    doctorId: '',
    testName: LAB_TEST_PRESETS[0].name,
    category: LAB_TEST_PRESETS[0].category,
    priority: 'ROUTINE',
    specimenType: LAB_TEST_PRESETS[0].specimen,
    notes: 'Routine diagnostic evaluation',
  });
  const [orderError, setOrderError] = useState('');
  const [submittingNewOrder, setSubmittingNewOrder] = useState(false);

  // Quick Enter Results Modal
  const [resultModalOrder, setResultModalOrder] = useState(null);
  const [resultForm, setResultForm] = useState({
    resultSummary: '',
    normalRange: '4.5 - 11.0 x10^9/L',
    isAbnormal: false,
    technicianNotes: 'Analyzed on automated bench analyzer.',
    finalizeReport: true,
  });
  const [resultError, setResultError] = useState('');
  const [submittingResults, setSubmittingResults] = useState(false);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const fetchDashboardData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [result, patientsList, doctorsList] = await Promise.all([
        laboratoryService.getDashboardOverview(),
        laboratoryService.getOrderablePatients().catch(() => []),
        laboratoryService.getOrderableDoctors().catch(() => []),
      ]);
      setData(result || {});
      setOrderPatients(Array.isArray(patientsList) ? patientsList : []);
      setOrderDoctors(Array.isArray(doctorsList) ? doctorsList : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load laboratory operational metrics. Verify server connectivity.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData(false);
  }, [fetchDashboardData]);

  const handleOpenCollectModal = (order) => {
    const generatedBarcode = `MED-LAB-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    setCollectError('');
    setCollectModalOrder(order);
    setCollectionForm({
      sampleBarcode: order.sampleBarcode || generatedBarcode,
      specimenType: order.specimenType || SPECIMEN_CONTAINER_OPTIONS[0],
      notes: 'Sample logged at collection station; container verified.',
      collectedBy: staffName,
    });
  };

  const handleSaveCollection = async (e) => {
    e.preventDefault();
    if (!collectionForm.sampleBarcode.trim()) {
      setCollectError('Please enter or generate a sample barcode.');
      return;
    }
    if (!collectionForm.specimenType) {
      setCollectError('Please select a specimen container type.');
      return;
    }
    setSubmittingCollection(true);
    setCollectError('');
    try {
      await laboratoryService.collectSample(collectModalOrder.id, collectionForm);
      setToast({
        type: 'success',
        title: 'Specimen Collected',
        message: `Barcode ${collectionForm.sampleBarcode} logged for ${collectModalOrder.testName}.`,
      });
      setCollectModalOrder(null);
      fetchDashboardData(true);
    } catch (err) {
      setCollectError(err?.response?.data?.message || 'Error recording specimen collection.');
    } finally {
      setSubmittingCollection(false);
    }
  };

  const handleSelectTestPreset = (selectedName) => {
    const preset = LAB_TEST_PRESETS.find((t) => t.name === selectedName);
    setNewOrderForm((prev) => ({
      ...prev,
      testName: selectedName,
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
    if (!newOrderForm.testName) {
      setOrderError('Please select a diagnostic test.');
      return;
    }

    setSubmittingNewOrder(true);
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
      setToast({
        type: 'success',
        title: 'Test Order Logged',
        message: `${newOrderForm.testName} added to laboratory queue.`,
      });
      setNewOrderModalOpen(false);
      fetchDashboardData(true);
    } catch (err) {
      setOrderError(
        err?.response?.data?.message || 'Error creating test request. Verify patient and ordering doctor.'
      );
    } finally {
      setSubmittingNewOrder(false);
    }
  };

  const handleSaveResults = async (e) => {
    e.preventDefault();
    if (!resultForm.resultSummary.trim()) {
      setResultError('Diagnostic result findings are required.');
      return;
    }
    setSubmittingResults(true);
    setResultError('');
    try {
      await laboratoryService.recordTestResults(resultModalOrder.id, resultForm);
      setToast({
        type: 'success',
        title: 'Results Recorded',
        message: `Diagnostic findings saved for ${resultModalOrder.testName}.`,
      });
      setResultModalOrder(null);
      fetchDashboardData(true);
    } catch (err) {
      setResultError(err?.response?.data?.message || 'Error recording diagnostic findings.');
    } finally {
      setSubmittingResults(false);
    }
  };

  const pipelineItems = useMemo(() => {
    const awaiting = data?.samplesAwaitingCollection ?? 0;
    const inProgress = data?.testsInProgress ?? 0;
    const completed = data?.reportsCompleted ?? 0;
    return [
      { label: 'Awaiting Specimen', count: awaiting, color: '#D97706' },
      { label: 'Bench Analysis', count: inProgress, color: '#6366F1' },
      { label: 'Reports Verified', count: completed, color: '#0D9488' },
    ];
  }, [data]);

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  if (loading) {
    return (
      <div>
        <PageHeader
          title={`${getGreeting()}, ${staffName}`}
          subtitle={`Clinical laboratory operations for ${todayFormatted}`}
        />
        <DashboardSkeleton cards={4} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`${getGreeting()}, ${staffName}`}
        subtitle={`Clinical laboratory operations for ${todayFormatted}`}
        actions={
          <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
            <Button variant="secondary" size="sm" onClick={() => fetchDashboardData(true)} loading={refreshing}>
              <RefreshIcon size={15} />
              Sync Queue
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setOrderError('');
                setNewOrderModalOpen(true);
              }}
            >
              <PlusIcon size={15} />
              New Test Order
            </Button>
          </div>
        }
      />

      {error && (
        <div style={{ marginBottom: '1.25rem' }}>
          <ErrorState message={error} onRetry={() => fetchDashboardData(false)} />
        </div>
      )}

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

      {(data?.criticalAbnormalFlags ?? 0) > 0 && (
        <div className="alert alert-error" style={{ justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <AlertTriangleIcon size={18} />
            <span>
              <strong>{data.criticalAbnormalFlags} critical / abnormal finding(s)</strong> flagged for physician verification.
            </span>
          </div>
          <Button variant="danger" size="sm" onClick={() => navigate('/laboratory/completed-tests')}>
            Review Findings
          </Button>
        </div>
      )}

      {/* KPI Metrics */}
      <div className="ms-kpi-grid">
        <StatCard
          title="Total Test Requests"
          value={data?.totalRequests ?? 0}
          subtitle="Diagnostic orders logged"
          icon={<DocumentIcon size={20} />}
          tone="navy"
        />
        <StatCard
          title="Awaiting Collection"
          value={data?.samplesAwaitingCollection ?? 0}
          subtitle="Specimens pending intake"
          icon={<FlaskIcon size={20} />}
          tone="warning"
        />
        <StatCard
          title="Tests In Progress"
          value={data?.testsInProgress ?? 0}
          subtitle="Under bench analysis"
          icon={<ActivityIcon size={20} />}
          tone="info"
        />
        <StatCard
          title="Reports Completed"
          value={data?.reportsCompleted ?? 0}
          subtitle="Verified diagnostic records"
          icon={<CheckCircleIcon size={20} />}
          tone="teal"
        />
      </div>

      {/* Main Split: Incoming Test Orders & Workflow Distribution */}
      <div className="ms-grid-asymmetric" style={{ marginBottom: '1.5rem' }}>
        <Card
          title="Today's Diagnostic Requests"
          subtitle={`${data?.todayRequests?.length ?? 0} active test request(s)`}
          headerAction={
            <Link to="/laboratory/test-requests" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-700)' }}>
              View All Orders
            </Link>
          }
          noPadding
        >
          {!data?.todayRequests || data.todayRequests.length === 0 ? (
            <EmptyState
              icon={<DocumentIcon size={24} />}
              title="No test requests logged today"
              description="Orders placed by doctors or front-desk diagnostic intake appear here immediately."
              action={
                <Button variant="primary" size="sm" onClick={() => setNewOrderModalOpen(true)}>
                  Create Test Order
                </Button>
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {data.todayRequests.slice(0, 6).map((order, idx, arr) => (
                <div
                  key={order.id}
                  style={{
                    padding: '1rem 1.25rem',
                    borderBottom: idx < arr.length - 1 ? '1px solid var(--border-light)' : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.85rem',
                  }}
                >
                  <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.94rem', color: 'var(--text-main)' }}>
                        {order.testName}
                      </strong>
                      <StatusBadge status={order.priority || 'ROUTINE'} />
                      <StatusBadge status={order.status} />
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      Patient: <strong style={{ color: 'var(--text-secondary)' }}>{order.patientName || `ID #${order.patientId}`}</strong>
                      {' • '}Doctor: {order.doctorName || 'Physician'}
                      {' • '}{formatDateTime(order.orderedAt)}
                    </div>
                  </div>

                  {order.sampleStatus === 'COLLECTED' ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setResultError('');
                        setResultModalOrder(order);
                        setResultForm({
                          resultSummary: order.resultSummary || '',
                          normalRange: order.normalRange || '4.5 - 11.0 x10^9/L',
                          isAbnormal: order.isAbnormal || false,
                          technicianNotes: order.technicianNotes || '',
                          finalizeReport: true,
                        });
                      }}
                    >
                      Enter Results
                    </Button>
                  ) : (
                    <Button variant="primary" size="sm" onClick={() => handleOpenCollectModal(order)}>
                      Collect Specimen
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <Card title="Diagnostic Workflow Pipeline" subtitle="Live volume across laboratory stages">
            <HorizontalBreakdownChart items={pipelineItems} total={data?.totalRequests || undefined} />
          </Card>

          <Card
            title="Pending Specimen Collection"
            subtitle="Orders awaiting phlebotomy intake"
            headerAction={
              <Link to="/laboratory/sample-collection" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-700)' }}>
                Collection Queue
              </Link>
            }
          >
            {!data?.pendingCollectionQueue || data.pendingCollectionQueue.length === 0 ? (
              <EmptyState
                icon={<FlaskIcon size={22} />}
                title="All specimens collected"
                description="No orders are waiting for specimen barcoding."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {data.pendingCollectionQueue.slice(0, 4).map((sample) => (
                  <div
                    key={sample.id}
                    style={{
                      padding: '0.85rem',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-light)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '180px' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)' }}>
                        {sample.patientName || `Patient #${sample.patientId}`}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {sample.testName} • {sample.specimenType || 'Specimen'}
                      </div>
                    </div>
                    <Button variant="primary" size="sm" onClick={() => handleOpenCollectModal(sample)}>
                      Collect
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Recently Completed Table */}
      <Card
        title="Recently Completed & Verified Tests"
        subtitle="Assays finalized for clinical review"
        headerAction={
          <Link to="/laboratory/completed-tests" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-700)' }}>
            View Completed Archive ({data?.recentlyCompleted?.length ?? 0})
          </Link>
        }
        noPadding
      >
        {!data?.recentlyCompleted || data.recentlyCompleted.length === 0 ? (
          <EmptyState
            icon={<CheckCircleIcon size={24} />}
            title="No completed tests yet"
            description="Completed reports appear here once bench verification is logged."
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Test Name</th>
                  <th>Patient</th>
                  <th>Barcode</th>
                  <th>Result Summary</th>
                  <th>Normal Range</th>
                  <th>Evaluation</th>
                </tr>
              </thead>
              <tbody>
                {data.recentlyCompleted.slice(0, 6).map((report) => (
                  <tr key={report.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{report.testName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{report.category || 'Clinical'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{report.patientName || `ID #${report.patientId}`}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{report.patientCode || 'PAT-REC'}</div>
                    </td>
                    <td>
                      <code style={{ fontSize: '0.78rem', backgroundColor: 'var(--bg-subtle)', padding: '0.2rem 0.45rem', borderRadius: 'var(--radius-sm)' }}>
                        {report.sampleBarcode || 'N/A'}
                      </code>
                    </td>
                    <td style={{ maxWidth: '240px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {report.resultSummary || 'Report logged.'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        by {report.finalizedBy || 'Lab Tech'}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {report.normalRange || 'Standard'}
                    </td>
                    <td>
                      <StatusBadge
                        status={report.isAbnormal ? 'DANGER' : 'COMPLETED'}
                        label={report.isAbnormal ? 'ABNORMAL' : 'NORMAL'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Collect Specimen Modal */}
      <Modal
        isOpen={Boolean(collectModalOrder)}
        onClose={() => !submittingCollection && setCollectModalOrder(null)}
        title={`Log Specimen Collection: ${collectModalOrder?.testName || ''}`}
        subtitle={collectModalOrder?.patientName || ''}
        size="sm"
      >
        <form onSubmit={handleSaveCollection}>
          {collectError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {collectError}
            </div>
          )}
          <fieldset disabled={submittingCollection} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="form-group">
              <label htmlFor="lab-col-barcode" className="form-label">Sample Barcode *</label>
              <input
                id="lab-col-barcode"
                type="text"
                className="form-input"
                required
                value={collectionForm.sampleBarcode}
                onChange={(e) => setCollectionForm({ ...collectionForm, sampleBarcode: e.target.value })}
                style={{ fontFamily: 'monospace' }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="lab-col-spec" className="form-label">Specimen Container Type *</label>
              <select
                id="lab-col-spec"
                className="form-select"
                value={collectionForm.specimenType}
                onChange={(e) => setCollectionForm({ ...collectionForm, specimenType: e.target.value })}
              >
                {SPECIMEN_CONTAINER_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="lab-col-by" className="form-label">Collected By</label>
              <input
                id="lab-col-by"
                type="text"
                className="form-input"
                value={collectionForm.collectedBy}
                onChange={(e) => setCollectionForm({ ...collectionForm, collectedBy: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="lab-col-notes" className="form-label">Collection Notes</label>
              <textarea
                id="lab-col-notes"
                rows="2"
                className="form-textarea"
                value={collectionForm.notes}
                onChange={(e) => setCollectionForm({ ...collectionForm, notes: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setCollectModalOrder(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submittingCollection}>
                Confirm Collection
              </Button>
            </div>
          </fieldset>
        </form>
      </Modal>

      {/* New Test Order Modal */}
      <Modal
        isOpen={newOrderModalOpen}
        onClose={() => !submittingNewOrder && setNewOrderModalOpen(false)}
        title="Create Diagnostic Test Order"
        subtitle="Log a laboratory request linked to an active patient and ordering doctor."
        size="md"
      >
        <form onSubmit={handleCreateOrder}>
          {orderError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {orderError}
            </div>
          )}
          <fieldset disabled={submittingNewOrder} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="ms-form-grid-2" style={{ marginBottom: '0.85rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="lab-new-pat" className="form-label">Patient *</label>
                <select
                  id="lab-new-pat"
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
                <label htmlFor="lab-new-doc" className="form-label">Ordering Physician *</label>
                <select
                  id="lab-new-doc"
                  className="form-select"
                  required
                  value={newOrderForm.doctorId}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, doctorId: e.target.value })}
                >
                  <option value="">Select ordering doctor...</option>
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
                <label htmlFor="lab-new-test" className="form-label">Diagnostic Panel / Test *</label>
                <select
                  id="lab-new-test"
                  className="form-select"
                  value={newOrderForm.testName}
                  onChange={(e) => handleSelectTestPreset(e.target.value)}
                >
                  {LAB_TEST_PRESETS.map((t) => (
                    <option key={t.name} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="lab-new-prio" className="form-label">Priority Level</label>
                <select
                  id="lab-new-prio"
                  className="form-select"
                  value={newOrderForm.priority}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, priority: e.target.value })}
                >
                  <option value="ROUTINE">Routine (Standard)</option>
                  <option value="URGENT">Urgent (Within 4 hrs)</option>
                  <option value="STAT">STAT (Immediate)</option>
                </select>
              </div>
            </div>

            <div className="ms-form-grid-2" style={{ marginBottom: '0.85rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="lab-new-cat" className="form-label">Category</label>
                <input
                  id="lab-new-cat"
                  type="text"
                  className="form-input"
                  value={newOrderForm.category}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, category: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="lab-new-spec" className="form-label">Required Specimen</label>
                <select
                  id="lab-new-spec"
                  className="form-select"
                  value={newOrderForm.specimenType}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, specimenType: e.target.value })}
                >
                  {SPECIMEN_CONTAINER_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="lab-new-notes" className="form-label">Clinical Indication</label>
              <textarea
                id="lab-new-notes"
                rows="2"
                className="form-textarea"
                value={newOrderForm.notes}
                onChange={(e) => setNewOrderForm({ ...newOrderForm, notes: e.target.value })}
                placeholder="Reason for diagnostic investigation..."
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOrderModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submittingNewOrder}>
                Submit Test Order
              </Button>
            </div>
          </fieldset>
        </form>
      </Modal>

      {/* Enter Results Modal */}
      <Modal
        isOpen={Boolean(resultModalOrder)}
        onClose={() => !submittingResults && setResultModalOrder(null)}
        title={`Enter Diagnostic Results: ${resultModalOrder?.testName || ''}`}
        subtitle={resultModalOrder?.patientName || ''}
        size="md"
      >
        <form onSubmit={handleSaveResults}>
          {resultError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {resultError}
            </div>
          )}
          <fieldset disabled={submittingResults} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="form-group">
              <label htmlFor="lab-res-sum" className="form-label">Observed Result Findings *</label>
              <textarea
                id="lab-res-sum"
                rows="3"
                className="form-textarea"
                required
                value={resultForm.resultSummary}
                onChange={(e) => setResultForm({ ...resultForm, resultSummary: e.target.value })}
                placeholder="Enter quantitative values and clinical observation..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="lab-res-range" className="form-label">Normal Reference Limits</label>
              <input
                id="lab-res-range"
                type="text"
                className="form-input"
                value={resultForm.normalRange}
                onChange={(e) => setResultForm({ ...resultForm, normalRange: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="lab-res-notes" className="form-label">Methodology & Instrumentation Notes</label>
              <textarea
                id="lab-res-notes"
                rows="2"
                className="form-textarea"
                value={resultForm.technicianNotes}
                onChange={(e) => setResultForm({ ...resultForm, technicianNotes: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={resultForm.isAbnormal}
                  onChange={(e) => setResultForm({ ...resultForm, isAbnormal: e.target.checked })}
                />
                Flag finding as Abnormal / Critical Alert
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={resultForm.finalizeReport}
                  onChange={(e) => setResultForm({ ...resultForm, finalizeReport: e.target.checked })}
                />
                Finalize report immediately for doctor review
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setResultModalOrder(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submittingResults}>
                Save Findings
              </Button>
            </div>
          </fieldset>
        </form>
      </Modal>
    </div>
  );
};

export default LaboratoryDashboard;
