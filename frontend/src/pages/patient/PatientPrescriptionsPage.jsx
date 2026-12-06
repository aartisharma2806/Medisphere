import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import patientService from '../../services/patientService';
import { formatDate } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ToastBanner from '../../components/common/ToastBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { CheckCircleIcon, DocumentIcon, PillIcon, RefreshIcon } from '../../components/common/Icons';

export const PatientPrescriptionsPage = () => {
  const [searchParams] = useSearchParams();
  const [allPrescriptions, setAllPrescriptions] = useState([]);
  const [patientProfile, setPatientProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [statusTab, setStatusTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') || '');
  const requestSeqRef = useRef(0);

  const [selectedRx, setSelectedRx] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);
  const [printTarget, setPrintTarget] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    patientService
      .getProfile()
      .then((profile) => {
        if (active && profile) setPatientProfile(profile);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fetchPrescriptions = useCallback(async () => {
    const reqId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const data = await patientService.getPrescriptions({ search: debouncedSearch });
      if (reqId !== requestSeqRef.current) return;
      setAllPrescriptions(Array.isArray(data) ? data : []);
    } catch (err) {
      if (reqId !== requestSeqRef.current) return;
      setError(err.response?.data?.message || 'Unable to load your prescriptions. Please retry.');
    } finally {
      if (reqId === requestSeqRef.current) setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchPrescriptions();
  }, [fetchPrescriptions]);

  const handleViewDetails = async (rx) => {
    setSelectedRx(rx);
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const fresh = await patientService.getPrescriptionDetails(rx.id);
      if (fresh) setSelectedRx(fresh);
    } catch (err) {
      setDetailsError(err.response?.data?.message || 'Could not refresh prescription details from the server.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handlePrintPrescription = (rx) => {
    setPrintTarget(rx);
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 40);
    });
  };

  const isActiveStatus = (status) => (status || 'ACTIVE').toUpperCase() === 'ACTIVE';
  const activeCount = allPrescriptions.filter((rx) => isActiveStatus(rx.status)).length;
  const pastCount = allPrescriptions.filter((rx) => !isActiveStatus(rx.status)).length;

  const visiblePrescriptions = allPrescriptions.filter((rx) => {
    if (statusTab === 'ACTIVE') return isActiveStatus(rx.status);
    if (statusTab === 'PAST') return !isActiveStatus(rx.status);
    return true;
  });

  const activePrintList = printTarget ? [printTarget] : visiblePrescriptions;

  return (
    <div>
      <div className="no-print">
        <PageHeader
          eyebrow="Pharmacy & Medication Orders • Read-Only"
          title="My Digital Prescriptions"
          subtitle="Review prescribed medications, dosage schedules, and print clean copies for your pharmacy."
          actions={
            <>
              <Button variant="outline" size="sm" onClick={fetchPrescriptions}>
                <RefreshIcon size={15} />
                Refresh
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handlePrintPrescription(null)} disabled={visiblePrescriptions.length === 0}>
                Print Filtered List
              </Button>
              <Link to="/patient/medical-records" className="btn btn-primary btn-sm">
                <DocumentIcon size={15} />
                Medical Records →
              </Link>
            </>
          }
        />

        <div className="ms-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <StatCard label="Total Prescriptions" value={loading ? '—' : allPrescriptions.length} sublabel="All verified orders" tone="navy" icon={<PillIcon />} />
          <StatCard label="Active Medications" value={loading ? '—' : activeCount} sublabel="Current active courses" tone="success" icon={<CheckCircleIcon />} />
          <StatCard label="Past Prescriptions" value={loading ? '—' : pastCount} sublabel="Completed or closed" tone="indigo" icon={<DocumentIcon />} />
        </div>

        <div className="filter-bar">
          <div className="ms-tabs" role="tablist" aria-label="Filter prescriptions">
            {[
              { key: 'ALL', label: 'All', count: allPrescriptions.length },
              { key: 'ACTIVE', label: 'Active', count: activeCount },
              { key: 'PAST', label: 'Past', count: pastCount },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusTab === tab.key}
                onClick={() => setStatusTab(tab.key)}
                className={`ms-tab ${statusTab === tab.key ? 'is-active' : ''}`.trim()}
              >
                <span>{tab.label}</span>
                <span className="ms-tab-count">{tab.count}</span>
              </button>
            ))}
          </div>

          <div style={{ flex: '1 1 240px', maxWidth: '350px' }}>
            <label htmlFor="prescription-search" style={{ position: 'absolute', left: '-9999px' }}>Search prescriptions</label>
            <input
              id="prescription-search"
              type="search"
              className="form-input"
              placeholder="Search medicine, Rx ID, doctor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading your verified prescriptions..." />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchPrescriptions} />
        ) : visiblePrescriptions.length === 0 ? (
          <EmptyState
            title="No prescriptions found"
            description={
              statusTab === 'ALL' && !searchQuery
                ? 'You do not have any digital prescriptions issued yet.'
                : 'No prescriptions matched your selected filter or search.'
            }
            action={
              (statusTab !== 'ALL' || searchQuery) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStatusTab('ALL');
                    setSearchQuery('');
                    setDebouncedSearch('');
                  }}
                >
                  Show All Prescriptions
                </Button>
              )
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {visiblePrescriptions.map((rx) => (
              <Card key={rx.id} interactive>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.9rem', marginBottom: '0.85rem' }}>
                  <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '0.78rem', fontWeight: 700, backgroundColor: 'var(--bg-subtle)', padding: '0.18rem 0.5rem', borderRadius: '4px' }}>
                        {rx.prescriptionCode || 'RX'}
                      </span>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        Prescribed {formatDate(rx.prescribedAt)}
                      </span>
                      <StatusBadge status={rx.status || 'ACTIVE'} />
                    </div>
                    <h3 style={{ fontSize: '1.1rem', margin: '0 0 0.2rem' }}>
                      {rx.medicationName}{' '}
                      {rx.dosage && <span style={{ color: 'var(--primary-700)', fontWeight: 700 }}>• {rx.dosage}</span>}
                    </h3>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Prescribed by <strong>{rx.doctorName || 'Doctor'}</strong>
                      {rx.doctorSpecialization ? ` (${rx.doctorSpecialization})` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <Button variant="outline" size="sm" onClick={() => handleViewDetails(rx)}>
                      Details
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => handlePrintPrescription(rx)}>
                      Print Rx
                    </Button>
                  </div>
                </div>

                <div className="ms-form-grid-2" style={{ backgroundColor: 'var(--bg-page)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', fontSize: '0.84rem' }}>
                  <div><strong>Frequency:</strong> {rx.frequency || 'As directed'}</div>
                  <div>
                    <strong>Duration:</strong> {rx.duration || 'As prescribed'}
                    {rx.quantity !== null && rx.quantity !== undefined ? ` • Qty: ${rx.quantity}` : ''}
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <strong>Instructions:</strong> {rx.instructions || 'Take as directed by your physician.'}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(selectedRx)}
        onClose={() => setSelectedRx(null)}
        title={selectedRx ? `${selectedRx.prescriptionCode || 'Prescription'} — ${selectedRx.medicationName}` : ''}
        subtitle="Verified Prescription Order • Read-Only"
        footer={
          <>
            {selectedRx && (
              <Button variant="primary" size="sm" onClick={() => handlePrintPrescription(selectedRx)}>
                Print Prescription
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setSelectedRx(null)}>
              Close
            </Button>
          </>
        }
      >
        {detailsLoading && <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Refreshing prescription status...</p>}
        <ToastBanner type="warning" message={detailsError} onDismiss={() => setDetailsError(null)} />

        {selectedRx && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="ms-form-grid-2" style={{ backgroundColor: 'var(--bg-page)', padding: '0.9rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div>
                <div className="form-label">Prescribing Doctor</div>
                <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{selectedRx.doctorName || 'Doctor'}</div>
                {selectedRx.doctorSpecialization && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--primary-700)', fontWeight: 600 }}>
                    {selectedRx.doctorSpecialization}
                  </div>
                )}
              </div>
              <div>
                <div className="form-label">Issued Date & Status</div>
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{formatDate(selectedRx.prescribedAt)}</div>
                <StatusBadge status={selectedRx.status || 'ACTIVE'} />
              </div>
            </div>

            <div className="ms-form-grid-2">
              <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                <div className="form-label">Medicine Name</div>
                <div style={{ fontWeight: 700, marginTop: '0.2rem' }}>{selectedRx.medicationName}</div>
              </div>
              <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                <div className="form-label">Dosage</div>
                <div style={{ fontWeight: 700, color: 'var(--primary-700)', marginTop: '0.2rem' }}>{selectedRx.dosage || 'Not specified'}</div>
              </div>
              <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                <div className="form-label">Frequency</div>
                <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>{selectedRx.frequency || 'Not specified'}</div>
              </div>
              <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                <div className="form-label">Duration & Quantity</div>
                <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>
                  {selectedRx.duration || 'Not specified'}
                  {selectedRx.quantity !== null && selectedRx.quantity !== undefined ? ` • Qty: ${selectedRx.quantity}` : ''}
                </div>
              </div>
            </div>

            {selectedRx.diagnosis && (
              <div>
                <div className="form-label" style={{ marginBottom: '0.25rem' }}>Associated Diagnosis</div>
                <div style={{ padding: '0.7rem 0.85rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--primary-50)', border: '1px solid var(--primary-200)', color: 'var(--primary-800)', fontWeight: 600 }}>
                  {selectedRx.diagnosis}
                </div>
              </div>
            )}

            <div>
              <div className="form-label" style={{ marginBottom: '0.25rem' }}>Administration Instructions</div>
              <div style={{ padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', lineHeight: 1.55 }}>
                {selectedRx.instructions || 'Take as directed by your physician.'}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Print-Only Prescription Sheet */}
      <div className="printable-prescription-sheet" style={{ display: 'none' }}>
        <style>{`@media print { .printable-prescription-sheet { display: block !important; } }`}</style>
        <div style={{ borderBottom: '2px solid #10243A', paddingBottom: '0.85rem', marginBottom: '1.15rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#10243A' }}>MediSphere Hospital System</div>
            <div style={{ fontSize: '0.85rem', color: '#475569' }}>Verified Digital Prescription Record</div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.82rem', color: '#1E293B' }}>
            <div><strong>Patient:</strong> {patientProfile?.fullName || 'Verified Patient'}</div>
            <div><strong>Patient Code:</strong> {patientProfile?.patientCode || '—'}</div>
            <div><strong>Printed:</strong> {formatDate(new Date())}</div>
          </div>
        </div>

        {activePrintList.map((rx) => (
          <div key={rx.id} style={{ border: '1px solid #CBD5E1', borderRadius: '8px', padding: '1rem', marginBottom: '0.85rem', pageBreakInside: 'avoid' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
              <strong style={{ fontSize: '1.05rem', color: '#10243A' }}>{rx.medicationName} — {rx.dosage}</strong>
              <span style={{ fontFamily: 'monospace', fontSize: '0.82rem', fontWeight: 700 }}>
                {rx.prescriptionCode || rx.id} ({rx.status || 'ACTIVE'})
              </span>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#334155', marginBottom: '0.25rem' }}>
              <strong>Prescriber:</strong> {rx.doctorName || 'Doctor'} {rx.doctorSpecialization ? `(${rx.doctorSpecialization})` : ''} • <strong>Date:</strong> {formatDate(rx.prescribedAt)}
            </div>
            <div style={{ fontSize: '0.85rem', color: '#334155', marginBottom: '0.25rem' }}>
              <strong>Frequency:</strong> {rx.frequency || 'Not specified'} • <strong>Duration:</strong> {rx.duration || 'Not specified'}
              {rx.quantity !== null && rx.quantity !== undefined ? ` • Quantity: ${rx.quantity}` : ''}
            </div>
            <div style={{ fontSize: '0.85rem', color: '#10243A' }}>
              <strong>Instructions:</strong> {rx.instructions || 'Take as directed.'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PatientPrescriptionsPage;
