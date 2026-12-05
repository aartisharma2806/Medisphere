import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import laboratoryService from '../../services/laboratoryService';

const SPECIMEN_CONTAINER_OPTIONS = [
  'Blood (EDTA / Lavender Top)',
  'Blood (SST / Gold Top)',
  'Blood (Sodium Citrate / Light Blue)',
  'Urine (Clean Catch Container)',
  'Nasopharyngeal Swab',
  'Tissue Biopsy / Formalin',
  'Cerebrospinal Fluid (Sterile Tube)',
];

export const LaboratoryDashboard = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  // Quick Sample Collection Modal
  const [collectModalOrder, setCollectModalOrder] = useState(null);
  const [collectionForm, setCollectionForm] = useState({
    sampleBarcode: '',
    specimenType: 'Blood (EDTA / Lavender Top)',
    notes: 'Venipuncture performed without complication.',
    collectedBy: '',
  });
  const [submittingCollection, setSubmittingCollection] = useState(false);

  // Quick New Test Order Modal
  const [newOrderModalOpen, setNewOrderModalOpen] = useState(false);
  const [orderPatients, setOrderPatients] = useState([]);
  const [orderDoctors, setOrderDoctors] = useState([]);
  const [newOrderForm, setNewOrderForm] = useState({
    patientId: '',
    doctorId: '',
    testName: 'Complete Blood Count (CBC)',
    category: 'Hematology',
    priority: 'ROUTINE',
    specimenType: 'Blood (EDTA / Lavender Top)',
    notes: 'Routine diagnostic evaluation',
  });
  const [submittingNewOrder, setSubmittingNewOrder] = useState(false);

  // Quick Enter Results Modal
  const [resultModalOrder, setResultModalOrder] = useState(null);
  const [resultForm, setResultForm] = useState({
    resultSummary: '',
    normalRange: '4.5 - 11.0 x10^9/L',
    isAbnormal: false,
    technicianNotes: 'Analyzed on Sysmex automated hematology analyzer.',
    finalizeReport: true,
  });
  const [submittingResults, setSubmittingResults] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [result, patientsList, doctorsList] = await Promise.all([
        laboratoryService.getDashboardOverview(),
        laboratoryService.getOrderablePatients().catch(() => []),
        laboratoryService.getOrderableDoctors().catch(() => []),
      ]);
      setData(result);
      setOrderPatients(patientsList || []);
      setOrderDoctors(doctorsList || []);
    } catch (err) {
      console.error('Failed to load laboratory dashboard overview:', err);
      setError('Unable to load laboratory operational metrics. Spring Boot service may be initialising.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Greeting based on time
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const rawName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ''}`.trim()
    : user?.user_metadata?.first_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}`.trim()
      : 'Diagnostic Specialist';
  const staffName = rawName;

  const currentDateFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  // Open Sample Collection Modal with default barcode
  const handleOpenCollectModal = (order) => {
    const generatedBarcode = `MED-LAB-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const resolvedSpecimen = order.specimenType === 'Blood (EDTA)'
      ? 'Blood (EDTA / Lavender Top)'
      : (order.specimenType || 'Blood (EDTA / Lavender Top)');
    setCollectModalOrder(order);
    setCollectionForm({
      sampleBarcode: order.sampleBarcode || generatedBarcode,
      specimenType: resolvedSpecimen,
      notes: 'Sample received in optimal condition.',
      collectedBy: staffName,
    });
  };

  const handleSaveCollection = async (e) => {
    e.preventDefault();
    if (!collectionForm.sampleBarcode.trim()) {
      alert('Please enter or scan a sample barcode.');
      return;
    }
    if (!collectionForm.specimenType?.trim()) {
      alert('Please select a specimen type.');
      return;
    }
    setSubmittingCollection(true);
    try {
      await laboratoryService.collectSample(collectModalOrder.id, collectionForm);
      setCollectModalOrder(null);
      await fetchDashboardData();
    } catch (err) {
      console.error('Failed to record specimen collection:', err);
      alert(err?.response?.data?.message || 'Error recording specimen collection. Please try again.');
    } finally {
      setSubmittingCollection(false);
    }
  };

  // Submit New Order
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
    if (!newOrderForm.testName.trim()) {
      alert('Please select or specify a test name.');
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
      setNewOrderModalOpen(false);
      setNewOrderForm({
        patientId: '',
        doctorId: '',
        testName: 'Complete Blood Count (CBC)',
        category: 'Hematology',
        priority: 'ROUTINE',
        specimenType: 'Blood (EDTA / Lavender Top)',
        notes: 'Routine diagnostic evaluation',
      });
      await fetchDashboardData();
    } catch (err) {
      console.error('Failed to create test request:', err);
      alert(err?.response?.data?.message || 'Error creating test request. Please verify patient and ordering doctor.');
    } finally {
      setSubmittingNewOrder(false);
    }
  };

  // Submit Results
  const handleSaveResults = async (e) => {
    e.preventDefault();
    if (!resultForm.resultSummary.trim()) {
      alert('Please enter diagnostic result findings.');
      return;
    }
    setSubmittingResults(true);
    try {
      await laboratoryService.recordTestResults(resultModalOrder.id, resultForm);
      setResultModalOrder(null);
      await fetchDashboardData();
    } catch (err) {
      console.error('Failed to record results:', err);
      alert(err?.response?.data?.message || 'Error recording test results. Please try again.');
    } finally {
      setSubmittingResults(false);
    }
  };

  const getPriorityBadgeStyle = (priority) => {
    switch (priority?.toUpperCase()) {
      case 'STAT':
        return { bg: '#fee2e2', color: '#dc2626', border: '#fca5a5', label: 'STAT (Urgent)' };
      case 'URGENT':
        return { bg: '#ffedd5', color: '#c2410c', border: '#fed7aa', label: 'Urgent' };
      default:
        return { bg: '#f1f5f9', color: '#475569', border: '#e2e8f0', label: 'Routine' };
    }
  };

  const getStatusBadgeStyle = (status) => {
    switch (status?.toUpperCase()) {
      case 'IN_PROGRESS':
        return { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', label: 'In Analysis' };
      case 'COMPLETED':
        return { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0', label: 'Completed' };
      case 'ORDERED':
      case 'PENDING':
        return { bg: '#fefce8', color: '#a16207', border: '#fef08a', label: 'Pending Intake' };
      default:
        return { bg: '#f8fafc', color: '#475569', border: '#e2e8f0', label: status || 'Pending' };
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
    <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* 1. Header Greeting & Status Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          backgroundColor: '#ffffff',
          padding: '1.35rem 1.6rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              {getGreeting()}, {staffName}
            </h1>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: '9999px',
                backgroundColor: '#f0fdf4',
                color: '#15803d',
                border: '1px solid #bbf7d0',
              }}
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#22c55e' }} />
              On Duty • Laboratory Operations
            </span>
          </div>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.875rem', color: '#64748b' }}>
            Monitor diagnostic workflows, log specimen intake, and verify clinical reports.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {/* Date Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.45rem 0.85rem',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '0.825rem',
              color: '#334155',
              fontWeight: 600,
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>{currentDateFormatted}</span>
          </div>

          {/* Quick Action: New Test Request */}
          <button
            type="button"
            onClick={() => setNewOrderModalOpen(true)}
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
              transition: 'background-color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#0f766e')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#0d9488')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>+ New Test Order</span>
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div
          style={{
            padding: '1rem 1.25rem',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '10px',
            color: '#b91c1c',
            fontSize: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchDashboardData}
            style={{
              background: 'none',
              border: 'none',
              color: '#b91c1c',
              fontWeight: 700,
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* 2. Four KPI Statistic Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '1rem',
        }}
      >
        {/* KPI 1: Total Test Requests */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              backgroundColor: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Test Requests
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, marginTop: '0.15rem' }}>
              {loading ? '--' : data?.totalRequests ?? 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#2563eb', marginTop: '0.2rem', fontWeight: 500 }}>
              Diagnostic orders logged
            </div>
          </div>
        </div>

        {/* KPI 2: Samples Awaiting Collection */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              backgroundColor: '#fffbeb',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 18h12" />
              <path d="M10 22h4" />
              <path d="m7 18 3-7V3h4v8l3 7" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Awaiting Collection
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, marginTop: '0.15rem' }}>
              {loading ? '--' : data?.samplesAwaitingCollection ?? 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#d97706', marginTop: '0.2rem', fontWeight: 500 }}>
              Specimens pending intake
            </div>
          </div>
        </div>

        {/* KPI 3: Tests In Progress */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              backgroundColor: '#f3e8ff',
              color: '#7c3aed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Tests In Progress
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, marginTop: '0.15rem' }}>
              {loading ? '--' : data?.testsInProgress ?? 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#7c3aed', marginTop: '0.2rem', fontWeight: 500 }}>
              Under active bench analysis
            </div>
          </div>
        </div>

        {/* KPI 4: Reports Completed */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              backgroundColor: '#ccfbf1',
              color: '#0d9488',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Reports Completed
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, marginTop: '0.15rem' }}>
              {loading ? '--' : data?.reportsCompleted ?? 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#0d9488', marginTop: '0.2rem', fontWeight: 500 }}>
              Verified diagnostic records
            </div>
          </div>
        </div>
      </div>

      {/* Critical Abnormal Alert (if any abnormal results exist) */}
      {!loading && (data?.criticalAbnormalFlags ?? 0) > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.85rem 1.25rem',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '10px',
            color: '#b91c1c',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: '#dc2626',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.9rem',
              }}
            >
              !
            </span>
            <div>
              <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>
                {data.criticalAbnormalFlags} Critical Abnormal Finding(s) Detected
              </span>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.8rem', color: '#991b1b' }}>
                Urgent physician alerts are required. Review completed reports immediately.
              </p>
            </div>
          </div>
          <Link
            to="/laboratory/completed-tests"
            style={{
              padding: '0.4rem 0.85rem',
              backgroundColor: '#dc2626',
              color: '#ffffff',
              borderRadius: '6px',
              textDecoration: 'none',
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
          >
            Review Flags →
          </Link>
        </div>
      )}

      {/* 3. Two-Column Workspace: Today's Test Requests vs Pending Sample Collection */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '1.5rem' }}>
        {/* LEFT: Today's Test Requests */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem 1.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: '#f0fdfa',
                  color: '#0d9488',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Today's Test Requests
              </h2>
            </div>
            <Link
              to="/laboratory/test-requests"
              style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0d9488', textDecoration: 'none' }}
            >
              View All ({data?.todayRequests?.length ?? 0}) →
            </Link>
          </div>

          <div style={{ flex: 1, overflowX: 'auto' }}>
            {loading ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.875rem' }}>
                Loading diagnostic requests...
              </div>
            ) : (!data?.todayRequests || data.todayRequests.length === 0) ? (
              <div
                style={{
                  padding: '3rem 1.5rem',
                  textAlign: 'center',
                  backgroundColor: '#f8fafc',
                  borderRadius: '8px',
                  border: '1px dashed #cbd5e1',
                }}
              >
                <p style={{ margin: 0, fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>
                  No test requests ordered today.
                </p>
                <p style={{ margin: '0.25rem 0 1rem', color: '#94a3b8', fontSize: '0.8rem' }}>
                  New diagnostic orders from attending doctors will appear here in real time.
                </p>
                <button
                  type="button"
                  onClick={() => setNewOrderModalOpen(true)}
                  style={{
                    padding: '0.45rem 0.9rem',
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '0.825rem',
                    fontWeight: 600,
                    color: '#0f172a',
                    cursor: 'pointer',
                  }}
                >
                  + Create Test Order
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {data.todayRequests.slice(0, 5).map((order) => {
                  const prioStyle = getPriorityBadgeStyle(order.priority);
                  const statusStyle = getStatusBadgeStyle(order.status);

                  return (
                    <div
                      key={order.id}
                      style={{
                        padding: '0.85rem 1rem',
                        backgroundColor: '#f8fafc',
                        borderRadius: '8px',
                        border: '1px solid #f1f5f9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        transition: 'border-color 0.15s ease',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f172a' }}>
                            {order.testName}
                          </span>
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: prioStyle.bg,
                              color: prioStyle.color,
                              border: `1px solid ${prioStyle.border}`,
                            }}
                          >
                            {prioStyle.label}
                          </span>
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 600,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: statusStyle.bg,
                              color: statusStyle.color,
                            }}
                          >
                            {statusStyle.label}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginTop: '0.35rem', fontSize: '0.775rem', color: '#64748b' }}>
                          <span>
                            <strong>Patient:</strong> {order.patientName || `ID #${order.patientId}`}
                          </span>
                          <span>•</span>
                          <span>
                            <strong>Doc:</strong> {order.doctorName || 'Attending Physician'}
                          </span>
                          <span>•</span>
                          <span>{formatDateTime(order.orderedAt)}</span>
                        </div>
                      </div>

                      <div>
                        {order.sampleStatus === 'COLLECTED' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setResultModalOrder(order);
                              setResultForm({
                                resultSummary: order.resultSummary || '',
                                normalRange: order.normalRange || '4.5 - 11.0 x10^9/L',
                                isAbnormal: order.isAbnormal || false,
                                technicianNotes: order.technicianNotes || '',
                                finalizeReport: true,
                              });
                            }}
                            style={{
                              padding: '0.4rem 0.75rem',
                              backgroundColor: '#eff6ff',
                              color: '#1d4ed8',
                              border: '1px solid #bfdbfe',
                              borderRadius: '6px',
                              fontSize: '0.775rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Enter Results
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenCollectModal(order)}
                            style={{
                              padding: '0.4rem 0.75rem',
                              backgroundColor: '#0d9488',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '0.775rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Collect Specimen
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Pending Sample Collection */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem 1.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: '#fffbeb',
                  color: '#d97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 18h12" />
                  <path d="M10 22h4" />
                  <path d="m7 18 3-7V3h4v8l3 7" />
                </svg>
              </div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Pending Sample Collection
              </h2>
            </div>
            <Link
              to="/laboratory/sample-collection"
              style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0d9488', textDecoration: 'none' }}
            >
              Collection Queue ({data?.pendingCollectionQueue?.length ?? 0}) →
            </Link>
          </div>

          <div style={{ flex: 1, overflowX: 'auto' }}>
            {loading ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.875rem' }}>
                Loading collection queue...
              </div>
            ) : (!data?.pendingCollectionQueue || data.pendingCollectionQueue.length === 0) ? (
              <div
                style={{
                  padding: '3rem 1.5rem',
                  textAlign: 'center',
                  backgroundColor: '#f8fafc',
                  borderRadius: '8px',
                  border: '1px dashed #cbd5e1',
                }}
              >
                <p style={{ margin: 0, fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>
                  All specimens have been collected!
                </p>
                <p style={{ margin: '0.25rem 0 0', color: '#94a3b8', fontSize: '0.8rem' }}>
                  The phlebotomy and intake desk is completely up to date.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {data.pendingCollectionQueue.slice(0, 5).map((sample) => (
                  <div
                    key={sample.id}
                    style={{
                      padding: '0.85rem 1rem',
                      backgroundColor: '#f8fafc',
                      borderRadius: '8px',
                      border: '1px solid #f1f5f9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f172a' }}>
                          {sample.patientName || `Patient #${sample.patientId}`}
                        </span>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: '4px',
                            backgroundColor: '#fffbeb',
                            color: '#b45309',
                            border: '1px solid #fde68a',
                          }}
                        >
                          {sample.specimenType || 'Specimen'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.2rem' }}>
                        {sample.testName} ({sample.category || 'General'})
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.2rem' }}>
                        Ordered by {sample.doctorName || 'Physician'} • {formatDateTime(sample.orderedAt)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenCollectModal(sample)}
                      style={{
                        padding: '0.45rem 0.85rem',
                        backgroundColor: '#0d9488',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '0.775rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Collect Sample
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. Recently Completed & Verified Tests */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1.35rem 1.6rem',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
              Recently Completed Diagnostic Tests
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
              Finalized laboratory analyses available to attending clinical staff.
            </p>
          </div>
          <Link
            to="/laboratory/completed-tests"
            style={{ fontSize: '0.825rem', fontWeight: 600, color: '#0d9488', textDecoration: 'none' }}
          >
            All Completed Tests ({data?.recentlyCompleted?.length ?? 0}) →
          </Link>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#475569' }}>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Test Order</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Patient</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Specimen Barcode</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Result Summary</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Reference Range</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Evaluation</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading completed diagnostic records...
                  </td>
                </tr>
              ) : (!data?.recentlyCompleted || data.recentlyCompleted.length === 0) ? (
                <tr>
                  <td colSpan="7" style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                    No completed tests today yet. When results are recorded, they will show here.
                  </td>
                </tr>
              ) : (
                data.recentlyCompleted.slice(0, 6).map((report) => (
                  <tr
                    key={report.id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      transition: 'background-color 0.1s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{report.testName}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{report.category || 'Clinical'}</div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ fontWeight: 600, color: '#1e293b' }}>{report.patientName || `ID #${report.patientId}`}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{report.patientCode || 'PAT-REC'}</div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <code style={{ fontSize: '0.775rem', backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', color: '#334155' }}>
                        {report.sampleBarcode || 'N/A'}
                      </code>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', maxWidth: '240px' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {report.resultSummary || 'Report logged.'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        by {report.finalizedBy || 'Lab Tech'}
                      </div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', color: '#475569' }}>
                      {report.normalRange || 'Standard'}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      {report.isAbnormal ? (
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
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                      <Link
                        to="/laboratory/reports"
                        style={{
                          padding: '0.35rem 0.75rem',
                          backgroundColor: '#f8fafc',
                          border: '1px solid #cbd5e1',
                          borderRadius: '6px',
                          fontSize: '0.775rem',
                          fontWeight: 600,
                          color: '#0f172a',
                          textDecoration: 'none',
                          display: 'inline-block',
                        }}
                      >
                        Print Report
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Collect Specimen Modal */}
      {collectModalOrder && (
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
              maxWidth: '520px',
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
                  Log Specimen Intake
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  {collectModalOrder.testName} • {collectModalOrder.patientName || `Patient #${collectModalOrder.patientId}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCollectModalOrder(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#64748b', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCollection} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Sample Barcode / Specimen ID *
                </label>
                <input
                  type="text"
                  required
                  value={collectionForm.sampleBarcode}
                  onChange={(e) => setCollectionForm({ ...collectionForm, sampleBarcode: e.target.value })}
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

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Specimen Container
                  </label>
                  <select
                    value={collectionForm.specimenType}
                    onChange={(e) => setCollectionForm({ ...collectionForm, specimenType: e.target.value })}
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
                    {collectionForm.specimenType && !SPECIMEN_CONTAINER_OPTIONS.includes(collectionForm.specimenType) && (
                      <option value={collectionForm.specimenType}>{collectionForm.specimenType}</option>
                    )}
                    {SPECIMEN_CONTAINER_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Phlebotomist / Technician
                  </label>
                  <input
                    type="text"
                    value={collectionForm.collectedBy}
                    onChange={(e) => setCollectionForm({ ...collectionForm, collectedBy: e.target.value })}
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
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Specimen Integrity Notes
                </label>
                <textarea
                  rows="3"
                  value={collectionForm.notes}
                  onChange={(e) => setCollectionForm({ ...collectionForm, notes: e.target.value })}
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
                  onClick={() => setCollectModalOrder(null)}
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
                  disabled={submittingCollection}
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
                  {submittingCollection ? 'Verifying...' : 'Confirm Intake & Print Barcode'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Create Diagnostic Test Order Modal */}
      {newOrderModalOpen && (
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
                  Create Diagnostic Test Order
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  Initiate a laboratory examination order for a registered hospital patient.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewOrderModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#64748b', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOrder} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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

                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Ordering Doctor *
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
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Diagnostic Examination / Test Name *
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
                    <option value="Thyroid Stimulating Hormone (TSH)">Thyroid Panel (TSH, Free T4)</option>
                    <option value="Routine Urinalysis with Microscopy">Urinalysis with Microscopy</option>
                    <option value="Coagulation PT / INR Panel">Coagulation PT / INR Panel</option>
                    <option value="Serum Troponin-I (High Sensitivity)">High Sensitivity Troponin-I</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Priority Level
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
                    <option value="ROUTINE">Routine (Standard)</option>
                    <option value="URGENT">Urgent (Within 4 hrs)</option>
                    <option value="STAT">STAT (Immediate Emergency)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Clinical Indication / Reason for Order
                </label>
                <textarea
                  rows="2"
                  value={newOrderForm.notes}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, notes: e.target.value })}
                  placeholder="e.g. Patient presents with persistent fatigue and mild dizziness..."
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
                  onClick={() => setNewOrderModalOpen(false)}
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
                  disabled={submittingNewOrder}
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
                  {submittingNewOrder ? 'Transmitting Order...' : 'Submit Diagnostic Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Enter Test Results Modal */}
      {resultModalOrder && (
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
                  Record Diagnostic Findings
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  {resultModalOrder.testName} • Specimen Barcode: {resultModalOrder.sampleBarcode || 'N/A'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResultModalOrder(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', color: '#64748b', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveResults} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Laboratory Findings & Quantitative Values *
                </label>
                <textarea
                  rows="3"
                  required
                  placeholder="e.g. WBC: 6.8 x10^9/L, RBC: 4.82 x10^12/L, Hemoglobin: 14.6 g/dL, Platelets: 245 x10^9/L. All parameters within expected physiological limits."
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
                  Physiological Reference Range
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

              {/* Abnormal Flag Toggle */}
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
                  id="isAbnormalCheck"
                  checked={resultForm.isAbnormal}
                  onChange={(e) => setResultForm({ ...resultForm, isAbnormal: e.target.checked })}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label htmlFor="isAbnormalCheck" style={{ fontSize: '0.85rem', fontWeight: 600, color: resultForm.isAbnormal ? '#b91c1c' : '#334155', cursor: 'pointer' }}>
                  Flag as Critical / Clinically Abnormal (triggers physician alert)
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
                  id="finalizeDashboardCheck"
                  checked={resultForm.finalizeReport}
                  onChange={(e) => setResultForm({ ...resultForm, finalizeReport: e.target.checked })}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label
                  htmlFor="finalizeDashboardCheck"
                  style={{ fontSize: '0.85rem', fontWeight: 600, color: resultForm.finalizeReport ? '#166534' : '#334155', cursor: 'pointer' }}
                >
                  Finalize and release verified diagnostic report upon saving
                </label>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Technician Methodology & Instrument Notes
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
                  onClick={() => setResultModalOrder(null)}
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
                    ? 'Saving Results...'
                    : resultForm.finalizeReport
                      ? 'Verify & Finalize Report'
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

export default LaboratoryDashboard;
