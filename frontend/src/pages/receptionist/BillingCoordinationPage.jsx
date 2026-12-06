import React, { useState, useEffect, useMemo, useCallback } from 'react';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { CreditCardIcon, CheckCircleIcon, ClockIcon, RefreshIcon, SearchIcon } from '../../components/common/Icons';
import { formatDateTime, formatCurrency } from '../../utils/formatters';

export const BillingCoordinationPage = () => {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedBillForPay, setSelectedBillForPay] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [amountPaid, setAmountPaid] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  const [selectedBillForReceipt, setSelectedBillForReceipt] = useState(null);

  const fetchBills = useCallback(async (isManual = false, searchOverride) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const data = await receptionistService.getBills({
        status: statusFilter,
        search: searchOverride !== undefined ? searchOverride : searchQuery,
      });
      setBills(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load outpatient billing invoices.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    fetchBills(false);
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchBills(false, searchQuery);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    fetchBills(false, '');
  };

  const handleOpenPayModal = (bill) => {
    setSelectedBillForPay(bill);
    setPaymentMethod('CASH');
    setAmountPaid(bill.totalAmount != null ? String(bill.totalAmount) : '100');
    setTransactionRef('');
    setPayError('');
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!selectedBillForPay) return;

    const amt = parseFloat(amountPaid);
    if (Number.isNaN(amt) || amt <= 0) {
      setPayError('Please enter a valid payment amount greater than zero.');
      return;
    }

    setPaying(true);
    setPayError('');
    try {
      const updated = await receptionistService.recordPayment(selectedBillForPay.appointmentId, {
        paymentMethod,
        amountPaid: amt,
        transactionReference: transactionRef.trim(),
      });
      setBills((prev) =>
        prev.map((b) => (b.appointmentId === selectedBillForPay.appointmentId ? updated : b))
      );
      setSelectedBillForPay(null);
      setSelectedBillForReceipt(updated);
      setToast({
        type: 'success',
        title: 'Payment Settled',
        message: `Invoice #${updated.invoiceNumber} settled for ${formatCurrency(updated.totalAmount)}.`,
      });
    } catch (err) {
      setPayError(err.response?.data?.message || err.message || 'Payment settlement failed.');
    } finally {
      setPaying(false);
    }
  };

  const metrics = useMemo(() => {
    const totalInvoiced = bills.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const totalPaid = bills
      .filter((b) => b.paymentStatus === 'PAID')
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const totalPending = bills
      .filter((b) => b.paymentStatus === 'PENDING')
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const paidCount = bills.filter((b) => b.paymentStatus === 'PAID').length;
    const pendingCount = bills.filter((b) => b.paymentStatus === 'PENDING').length;

    return {
      totalCount: bills.length,
      totalInvoiced,
      totalPaid,
      totalPending,
      paidCount,
      pendingCount,
    };
  }, [bills]);

  return (
    <div>
      <PageHeader
        title="Billing Coordination"
        subtitle="Collect OPD consultation fees, reconcile pending invoices, and print official receipts."
        actions={
          <Button variant="secondary" size="sm" onClick={() => fetchBills(true)} loading={refreshing}>
            <RefreshIcon size={15} />
            Sync Ledger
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

      {/* KPI Metrics */}
      <div className="ms-kpi-grid">
        <StatCard
          title="Total Invoiced"
          value={formatCurrency(metrics.totalInvoiced)}
          subtitle={`${metrics.totalCount} total ledger entries`}
          icon={<CreditCardIcon size={20} />}
          tone="navy"
        />
        <StatCard
          title="Collected Revenue"
          value={formatCurrency(metrics.totalPaid)}
          subtitle={`${metrics.paidCount} settled invoice${metrics.paidCount === 1 ? '' : 's'}`}
          icon={<CheckCircleIcon size={20} />}
          tone="success"
        />
        <StatCard
          title="Pending Collections"
          value={formatCurrency(metrics.totalPending)}
          subtitle={`${metrics.pendingCount} unpaid invoice${metrics.pendingCount === 1 ? '' : 's'}`}
          icon={<ClockIcon size={20} />}
          tone="warning"
        />
      </div>

      {/* Filters & Search */}
      <Card style={{ marginBottom: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div className="ms-tabs" style={{ marginBottom: 0, borderBottom: 'none' }}>
            {[
              { id: 'ALL', label: 'All Invoices' },
              { id: 'PENDING', label: 'Pending Collection' },
              { id: 'PAID', label: 'Paid & Settled' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`ms-tab ${statusFilter === tab.id ? 'active' : ''}`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.5rem', flex: '1 1 280px', maxWidth: '460px' }}>
            <div style={{ flex: 1, position: 'relative' }}>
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
                type="text"
                className="form-input"
                placeholder="Search Invoice #, Patient name, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
              />
            </div>
            <Button type="submit" variant="primary" size="sm">Search</Button>
            {searchQuery && (
              <Button type="button" variant="outline" size="sm" onClick={handleClearSearch}>
                Clear
              </Button>
            )}
          </form>
        </div>
      </Card>

      {/* Invoices Table */}
      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={6} cols={6} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={() => fetchBills(false)} />
          </div>
        ) : bills.length === 0 ? (
          <EmptyState
            icon={<CreditCardIcon size={26} />}
            title="No billing records found"
            description={
              searchQuery
                ? `No invoices matched "${searchQuery}".`
                : 'No consultation invoices match the selected status filter.'
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Patient</th>
                  <th>Physician</th>
                  <th>Issued</th>
                  <th>Consultation Fee</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((bill) => {
                  const isPaid = bill.paymentStatus === 'PAID';
                  return (
                    <tr key={bill.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-main)' }}>
                          {bill.invoiceNumber}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Appt #{bill.appointmentNumber}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{bill.patientName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {bill.patientCode}{bill.patientPhone ? ` • ${bill.patientPhone}` : ''}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{bill.doctorName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{bill.doctorSpecialization}</div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {formatDateTime(bill.createdAt)}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                          {formatCurrency(bill.totalAmount ?? 0)}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>OPD Consultation</div>
                      </td>
                      <td>
                        <StatusBadge status={bill.paymentStatus || 'PENDING'} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {isPaid ? (
                          <Button variant="secondary" size="sm" onClick={() => setSelectedBillForReceipt(bill)}>
                            View Receipt
                          </Button>
                        ) : (
                          <Button variant="primary" size="sm" onClick={() => handleOpenPayModal(bill)}>
                            Collect Payment
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Collect Payment Modal */}
      <Modal
        isOpen={Boolean(selectedBillForPay)}
        onClose={() => !paying && setSelectedBillForPay(null)}
        title={`Collect Payment: ${selectedBillForPay?.invoiceNumber || ''}`}
        subtitle={`${selectedBillForPay?.patientName || ''} (${selectedBillForPay?.patientCode || ''})`}
        size="sm"
      >
        <form onSubmit={handleConfirmPayment}>
          {payError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {payError}
            </div>
          )}
          <fieldset disabled={paying} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="form-group">
              <label htmlFor="pay-method" className="form-label">Payment Method</label>
              <select
                id="pay-method"
                className="form-select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="CASH">Cash</option>
                <option value="CARD">Debit / Credit Card (POS)</option>
                <option value="UPI">UPI / QR Transfer</option>
                <option value="INSURANCE">Insurance / Corporate</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="pay-amount" className="form-label">Amount Collected (INR)</label>
              <input
                id="pay-amount"
                type="number"
                step="0.01"
                min="0.01"
                className="form-input"
                required
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
              />
              {selectedBillForPay && (
                <p style={{ margin: '0.3rem 0 0', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Consultation tariff: {formatCurrency(selectedBillForPay.consultationFee ?? selectedBillForPay.totalAmount ?? 0)}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="pay-ref" className="form-label">Transaction Reference / POS Slip # (Optional)</label>
              <input
                id="pay-ref"
                type="text"
                className="form-input"
                placeholder="e.g. UPI-TXN-884920"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => setSelectedBillForPay(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="success" size="sm" loading={paying}>
                Confirm & Generate Receipt
              </Button>
            </div>
          </fieldset>
        </form>
      </Modal>

      {/* Official Receipt Modal */}
      <Modal
        isOpen={Boolean(selectedBillForReceipt)}
        onClose={() => setSelectedBillForReceipt(null)}
        title="Official Hospital Payment Receipt"
        subtitle={selectedBillForReceipt ? `Invoice #${selectedBillForReceipt.invoiceNumber}` : ''}
        size="md"
        footer={
          <div className="no-print" style={{ display: 'flex', gap: '0.625rem', justifyContent: 'flex-end', width: '100%' }}>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              Print Receipt
            </Button>
            <Button variant="primary" size="sm" onClick={() => setSelectedBillForReceipt(null)}>
              Close
            </Button>
          </div>
        }
      >
        {selectedBillForReceipt && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '0.75rem',
                paddingBottom: '1rem',
                borderBottom: '2px solid var(--primary-600)',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--navy-900)' }}>
                  MediSphere Healthcare
                </h3>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  OPD Billing & Front Desk Accounts
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <StatusBadge status="COMPLETED" label="PAID IN FULL" />
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                  {formatDateTime(selectedBillForReceipt.paidAt || selectedBillForReceipt.createdAt)}
                </div>
              </div>
            </div>

            <div className="ms-form-grid-2" style={{ gap: '0.85rem', fontSize: '0.85rem' }}>
              <div style={{ padding: '0.85rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                  Patient Information
                </div>
                <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{selectedBillForReceipt.patientName}</div>
                <div style={{ color: 'var(--text-secondary)', fontFamily: 'monospace' }}>{selectedBillForReceipt.patientCode}</div>
                {selectedBillForReceipt.patientPhone && (
                  <div style={{ color: 'var(--text-muted)' }}>{selectedBillForReceipt.patientPhone}</div>
                )}
              </div>

              <div style={{ padding: '0.85rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                  Billing Reference
                </div>
                <div style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-main)' }}>
                  #{selectedBillForReceipt.invoiceNumber}
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>Token #{selectedBillForReceipt.appointmentNumber}</div>
                <div style={{ color: 'var(--text-muted)' }}>
                  {selectedBillForReceipt.doctorName} ({selectedBillForReceipt.doctorSpecialization})
                </div>
              </div>
            </div>

            <div className="table-responsive">
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Department</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <div style={{ fontWeight: 600 }}>Outpatient Consultation Fee</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Clinical assessment & OPD visit</div>
                    </td>
                    <td>{selectedBillForReceipt.doctorSpecialization}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>
                      {formatCurrency(selectedBillForReceipt.consultationFee ?? selectedBillForReceipt.totalAmount ?? 0)}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <div style={{ fontWeight: 600 }}>Front-Desk Registration Fee</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>EHR & queue coordination</div>
                    </td>
                    <td>Front Desk</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#047857' }}>Waived</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: '0.85rem',
                borderTop: '1px solid var(--border-color)',
              }}
            >
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Method: <strong>{selectedBillForReceipt.paymentMethod || 'CASH'}</strong>
                {selectedBillForReceipt.transactionReference && ` (${selectedBillForReceipt.transactionReference})`}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Paid</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--navy-900)' }}>
                  {formatCurrency(selectedBillForReceipt.totalAmount ?? 0)}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default BillingCoordinationPage;
