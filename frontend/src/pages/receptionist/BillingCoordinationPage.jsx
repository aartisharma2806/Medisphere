import React, { useState, useEffect, useMemo, useRef } from 'react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import receptionistService from '../../services/receptionistService';

export const BillingCoordinationPage = () => {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, PENDING, PAID
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Payment modal state
  const [selectedBillForPay, setSelectedBillForPay] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [amountPaid, setAmountPaid] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);

  // Receipt modal state
  const [selectedBillForReceipt, setSelectedBillForReceipt] = useState(null);
  const receiptPrintRef = useRef(null);

  const fetchBills = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await receptionistService.getBills({
        status: statusFilter,
        search: searchQuery,
      });
      setBills(data);
    } catch (err) {
      console.error('[MediSphere] Failed to load bills:', err);
      setError(err.response?.data?.message || err.message || 'Unable to retrieve billing records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchBills();
  };

  const handleOpenPayModal = (bill) => {
    setSelectedBillForPay(bill);
    setPaymentMethod('CASH');
    setAmountPaid(bill.totalAmount != null ? bill.totalAmount.toString() : '100');
    setTransactionRef('');
    setPayError(null);
  };

  const handleClosePayModal = () => {
    setSelectedBillForPay(null);
    setPayError(null);
    setPaying(false);
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!selectedBillForPay) return;

    const amt = parseFloat(amountPaid);
    if (isNaN(amt) || amt <= 0) {
      setPayError('Please enter a valid payment amount greater than zero.');
      return;
    }

    setPaying(true);
    setPayError(null);

    try {
      const updated = await receptionistService.recordPayment(selectedBillForPay.appointmentId, {
        paymentMethod,
        amountPaid: amt,
        transactionReference: transactionRef.trim(),
      });

      // Update in local state
      setBills((prev) =>
        prev.map((b) => (b.appointmentId === selectedBillForPay.appointmentId ? updated : b))
      );

      // Auto switch to receipt view so the receptionist can print immediately
      setSelectedBillForPay(null);
      setSelectedBillForReceipt(updated);
    } catch (err) {
      console.error('[MediSphere] Payment failed:', err);
      setPayError(err.response?.data?.message || err.message || 'Payment processing failed.');
    } finally {
      setPaying(false);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  // KPI Calculations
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

  const formatDate = (isoString) => {
    if (!isoString) return '--';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                background: '#e0e7ff',
                color: '#4338ca',
                padding: '3px 8px',
                borderRadius: '6px',
              }}
            >
              Finance & Invoicing
            </span>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Front Desk OPD Billing</span>
          </div>
          <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
            Billing Coordination
          </h1>
          <p style={{ color: '#64748b', fontSize: '14px', margin: '4px 0 0' }}>
            Collect consultation fees, track pending payments, and generate official patient receipts.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Button
            variant="outline"
            onClick={() => fetchBills(true)}
            disabled={refreshing || loading}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', height: '40px' }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }}
            >
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            {refreshing ? 'Updating...' : 'Refresh Records'}
          </Button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <Card style={{ padding: '20px', borderLeft: '4px solid #6366f1' }}>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Total Invoices</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', marginTop: '6px' }}>
            {metrics.totalCount}
          </div>
          <div style={{ fontSize: '12px', color: '#6366f1', marginTop: '4px' }}>
            ${metrics.totalInvoiced.toFixed(2)} invoiced
          </div>
        </Card>

        <Card style={{ padding: '20px', borderLeft: '4px solid #10b981' }}>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Paid Collections</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#10b981', marginTop: '6px' }}>
            ${metrics.totalPaid.toFixed(2)}
          </div>
          <div style={{ fontSize: '12px', color: '#059669', marginTop: '4px' }}>
            {metrics.paidCount} bills settled
          </div>
        </Card>

        <Card style={{ padding: '20px', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Pending Collection</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#d97706', marginTop: '6px' }}>
            ${metrics.totalPending.toFixed(2)}
          </div>
          <div style={{ fontSize: '12px', color: '#b45309', marginTop: '4px' }}>
            {metrics.pendingCount} patients awaiting payment
          </div>
        </Card>

        <Card style={{ padding: '20px', borderLeft: '4px solid #0284c7' }}>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Settlement Rate</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#0284c7', marginTop: '6px' }}>
            {metrics.totalCount > 0 ? Math.round((metrics.paidCount / metrics.totalCount) * 100) : 0}%
          </div>
          <div style={{ fontSize: '12px', color: '#0369a1', marginTop: '4px' }}>
            OPD collection clearance
          </div>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          {/* Status Tabs */}
          <div
            style={{
              display: 'inline-flex',
              background: '#f1f5f9',
              padding: '4px',
              borderRadius: '8px',
            }}
          >
            {[
              { id: 'ALL', label: 'All Invoices' },
              { id: 'PENDING', label: `Pending (${metrics.pendingCount})` },
              { id: 'PAID', label: `Paid (${metrics.paidCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  border: 'none',
                  background: statusFilter === tab.id ? '#ffffff' : 'transparent',
                  color: statusFilter === tab.id ? '#0f172a' : '#64748b',
                  fontWeight: statusFilter === tab.id ? '700' : '500',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  boxShadow: statusFilter === tab.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleSearchSubmit}
            style={{ display: 'flex', gap: '8px', flex: '1', maxWidth: '420px', minWidth: '260px' }}
          >
            <input
              type="text"
              placeholder="Search Invoice #, Patient name, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                flex: 1,
                padding: '10px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '13px',
                outline: 'none',
              }}
            />
            <Button type="submit" variant="primary" style={{ padding: '10px 18px', fontSize: '13px' }}>
              Search
            </Button>
            {searchQuery && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchQuery('');
                  receptionistService.getBills({ status: statusFilter, search: '' }).then(setBills);
                }}
                style={{ padding: '10px 14px', fontSize: '13px' }}
              >
                Clear
              </Button>
            )}
          </form>
        </div>
      </Card>

      {/* Error state */}
      {error && (
        <Card
          style={{
            padding: '16px 20px',
            marginBottom: '20px',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '18px' }}>⚠️</span>
            <span style={{ fontSize: '14px', fontWeight: '500' }}>{error}</span>
          </div>
          <Button variant="outline" size="small" onClick={() => fetchBills()}>
            Retry
          </Button>
        </Card>
      )}

      {/* Main Billing Invoices Table */}
      <Card style={{ padding: '0', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <LoadingSpinner size="large" />
            <p style={{ marginTop: '16px', color: '#64748b', fontSize: '14px' }}>
              Loading outpatient billing ledger...
            </p>
          </div>
        ) : bills.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                background: '#f1f5f9',
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
                color: '#94a3b8',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: '0 0 6px' }}>
              No billing records found
            </h3>
            <p style={{ color: '#64748b', fontSize: '13px', margin: 0, maxWidth: '400px', marginInline: 'auto' }}>
              {searchQuery
                ? `No invoices match "${searchQuery}". Try a different search query.`
                : 'There are currently no consultation invoices under the selected status filter.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '14px 18px', fontWeight: '700', color: '#475569' }}>Invoice #</th>
                  <th style={{ padding: '14px 18px', fontWeight: '700', color: '#475569' }}>Patient Details</th>
                  <th style={{ padding: '14px 18px', fontWeight: '700', color: '#475569' }}>Physician</th>
                  <th style={{ padding: '14px 18px', fontWeight: '700', color: '#475569' }}>Issued Date</th>
                  <th style={{ padding: '14px 18px', fontWeight: '700', color: '#475569' }}>Fee</th>
                  <th style={{ padding: '14px 18px', fontWeight: '700', color: '#475569' }}>Status</th>
                  <th style={{ padding: '14px 18px', fontWeight: '700', color: '#475569', textAlign: 'right' }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {bills.map((bill) => {
                  const isPaid = bill.paymentStatus === 'PAID';
                  return (
                    <tr
                      key={bill.id}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      {/* Invoice Number */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: '700', color: '#0f172a', fontFamily: 'monospace' }}>
                          {bill.invoiceNumber}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                          Appt: #{bill.appointmentNumber}
                        </div>
                      </td>

                      {/* Patient Details */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: '600', color: '#0f172a' }}>{bill.patientName}</div>
                        <div style={{ display: 'flex', gap: '8px', fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                          <span style={{ fontFamily: 'monospace' }}>{bill.patientCode}</span>
                          {bill.patientPhone && <span>• {bill.patientPhone}</span>}
                        </div>
                      </td>

                      {/* Doctor Details */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: '600', color: '#1e293b' }}>{bill.doctorName}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>{bill.doctorSpecialization}</div>
                      </td>

                      {/* Issued Date */}
                      <td style={{ padding: '14px 18px', color: '#475569' }}>
                        {formatDate(bill.createdAt)}
                      </td>

                      {/* Fee */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '14px' }}>
                          ${(bill.totalAmount || 0).toFixed(2)}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>Consultation</div>
                      </td>

                      {/* Payment Status */}
                      <td style={{ padding: '14px 18px' }}>
                        {isPaid ? (
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              background: '#dcfce7',
                              color: '#15803d',
                              padding: '4px 10px',
                              borderRadius: '20px',
                              fontSize: '12px',
                              fontWeight: '600',
                            }}
                          >
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16a34a' }} />
                            PAID ({bill.paymentMethod || 'SETTLED'})
                          </div>
                        ) : (
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              background: '#fef3c7',
                              color: '#b45309',
                              padding: '4px 10px',
                              borderRadius: '20px',
                              fontSize: '12px',
                              fontWeight: '600',
                            }}
                          >
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#d97706' }} />
                            PENDING PAYMENT
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                          {!isPaid ? (
                            <Button
                              variant="primary"
                              size="small"
                              onClick={() => handleOpenPayModal(bill)}
                              style={{
                                background: '#10b981',
                                borderColor: '#10b981',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                                <line x1="1" y1="10" x2="23" y2="10" />
                              </svg>
                              Record Payment
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="small"
                              onClick={() => setSelectedBillForReceipt(bill)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                color: '#0369a1',
                                borderColor: '#bae6fd',
                                background: '#f0f9ff',
                              }}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="6 9 6 2 18 2 18 9" />
                                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                                <rect x="6" y="14" width="12" height="8" />
                              </svg>
                              Receipt
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Record Payment Modal */}
      {selectedBillForPay && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '520px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              overflow: 'hidden',
              animation: 'modalSlideIn 0.2s ease-out',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: '#f8fafc',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
                  Collect Consultation Payment
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>
                  Invoice {selectedBillForPay.invoiceNumber} • Appt #{selectedBillForPay.appointmentNumber}
                </p>
              </div>
              <button
                onClick={handleClosePayModal}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#94a3b8',
                  fontSize: '22px',
                  cursor: 'pointer',
                  padding: '4px',
                  lineHeight: '1',
                }}
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleConfirmPayment} style={{ padding: '24px' }}>
              {payError && (
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: '8px',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#991b1b',
                    fontSize: '13px',
                    marginBottom: '16px',
                  }}
                >
                  {payError}
                </div>
              )}

              {/* Patient / Doctor Summary Box */}
              <div
                style={{
                  background: '#f8fafc',
                  padding: '14px 16px',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  marginBottom: '20px',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px',
                  fontSize: '13px',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>PATIENT</div>
                  <div style={{ fontWeight: '700', color: '#0f172a', marginTop: '2px' }}>
                    {selectedBillForPay.patientName}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>
                    {selectedBillForPay.patientCode}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>PHYSICIAN</div>
                  <div style={{ fontWeight: '700', color: '#0f172a', marginTop: '2px' }}>
                    {selectedBillForPay.doctorName}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    {selectedBillForPay.doctorSpecialization}
                  </div>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>
                  Payment Method <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                  {['CASH', 'CARD', 'UPI', 'INSURANCE'].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      style={{
                        padding: '10px 8px',
                        borderRadius: '8px',
                        border: paymentMethod === method ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        background: paymentMethod === method ? '#eff6ff' : '#ffffff',
                        color: paymentMethod === method ? '#1d4ed8' : '#475569',
                        fontWeight: paymentMethod === method ? '700' : '500',
                        fontSize: '12px',
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount to Pay */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Amount Received ($) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#64748b',
                      fontWeight: '700',
                    }}
                  >
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 28px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '15px',
                      fontWeight: '700',
                      color: '#0f172a',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#64748b' }}>
                  Standard consultation tariff for {selectedBillForPay.doctorSpecialization} is ${selectedBillForPay.consultationFee}.
                </p>
              </div>

              {/* Transaction Reference / Note */}
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Transaction Reference / POS Slip #
                  <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '400', marginLeft: '6px' }}>(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. UPI-TXN-884920 or POS #4421"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Modal Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <Button type="button" variant="outline" onClick={handleClosePayModal} disabled={paying}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={paying}
                  style={{ background: '#10b981', borderColor: '#10b981' }}
                >
                  {paying ? 'Recording Settlement...' : 'Confirm & Generate Receipt'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Printable Receipt Modal */}
      {selectedBillForReceipt && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '580px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
              overflow: 'hidden',
              animation: 'modalSlideIn 0.2s ease-out',
            }}
          >
            {/* Action Bar */}
            <div
              style={{
                padding: '14px 20px',
                background: '#f8fafc',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}>
                Official Hospital Invoice & Receipt
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Button
                  variant="primary"
                  size="small"
                  onClick={handlePrintReceipt}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 6 2 18 2 18 9" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                    <rect x="6" y="14" width="12" height="8" />
                  </svg>
                  Print Receipt
                </Button>
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => setSelectedBillForReceipt(null)}
                >
                  Close
                </Button>
              </div>
            </div>

            {/* Printable Area */}
            <div
              ref={receiptPrintRef}
              style={{
                padding: '32px 36px',
                background: '#ffffff',
                color: '#0f172a',
                fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              }}
            >
              {/* Receipt Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  borderBottom: '2px solid #0284c7',
                  paddingBottom: '20px',
                  marginBottom: '20px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        background: '#0284c7',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                        fontWeight: '900',
                        fontSize: '14px',
                      }}
                    >
                      +
                    </div>
                    <span style={{ fontSize: '18px', fontWeight: '900', letterSpacing: '-0.02em', color: '#0f172a' }}>
                      MediSphere Healthcare
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    100 Metro Health Parkway, Medical Plaza Suite 400
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    Tel: (800) 555-MEDI • opd-desk@medisphere.health
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div
                    style={{
                      display: 'inline-block',
                      border: '2px solid #16a34a',
                      color: '#16a34a',
                      padding: '4px 12px',
                      borderRadius: '6px',
                      fontWeight: '800',
                      fontSize: '12px',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                    }}
                  >
                    PAID IN FULL
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                    Date: {formatDate(selectedBillForReceipt.paidAt || selectedBillForReceipt.createdAt)}
                  </div>
                </div>
              </div>

              {/* Invoice Meta Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '16px',
                  marginBottom: '24px',
                  fontSize: '12px',
                }}
              >
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                  <div style={{ fontWeight: '700', color: '#475569', marginBottom: '6px', textTransform: 'uppercase', fontSize: '10px' }}>
                    Patient Information
                  </div>
                  <div style={{ fontWeight: '700', fontSize: '14px', color: '#0f172a' }}>
                    {selectedBillForReceipt.patientName}
                  </div>
                  <div style={{ color: '#64748b', marginTop: '2px', fontFamily: 'monospace' }}>
                    Patient ID: {selectedBillForReceipt.patientCode}
                  </div>
                  {selectedBillForReceipt.patientPhone && (
                    <div style={{ color: '#64748b', marginTop: '2px' }}>
                      Contact: {selectedBillForReceipt.patientPhone}
                    </div>
                  )}
                </div>

                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                  <div style={{ fontWeight: '700', color: '#475569', marginBottom: '6px', textTransform: 'uppercase', fontSize: '10px' }}>
                    Billing Reference
                  </div>
                  <div style={{ fontWeight: '700', fontSize: '13px', color: '#0f172a', fontFamily: 'monospace' }}>
                    Invoice #: {selectedBillForReceipt.invoiceNumber}
                  </div>
                  <div style={{ color: '#64748b', marginTop: '2px' }}>
                    Appt Token: #{selectedBillForReceipt.appointmentNumber}
                  </div>
                  <div style={{ color: '#64748b', marginTop: '2px' }}>
                    Doctor: {selectedBillForReceipt.doctorName} ({selectedBillForReceipt.doctorSpecialization})
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '20px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #cbd5e1', color: '#475569' }}>
                    <th style={{ textAlign: 'left', padding: '8px 0', fontWeight: '700' }}>Item Description</th>
                    <th style={{ textAlign: 'center', padding: '8px 0', fontWeight: '700' }}>Dept / Provider</th>
                    <th style={{ textAlign: 'right', padding: '8px 0', fontWeight: '700' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 0' }}>
                      <div style={{ fontWeight: '600', color: '#0f172a' }}>Outpatient Consultation Fee</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>Primary clinical assessment & triage</div>
                    </td>
                    <td style={{ padding: '10px 0', textAlign: 'center', color: '#64748b' }}>
                      {selectedBillForReceipt.doctorSpecialization}
                    </td>
                    <td style={{ padding: '10px 0', textAlign: 'right', fontWeight: '700', color: '#0f172a' }}>
                      ${(selectedBillForReceipt.consultationFee || 100).toFixed(2)}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 0' }}>
                      <div style={{ fontWeight: '600', color: '#0f172a' }}>Front-Desk OPD Registration</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>Digital record filing & patient queueing</div>
                    </td>
                    <td style={{ padding: '10px 0', textAlign: 'center', color: '#64748b' }}>Front Desk</td>
                    <td style={{ padding: '10px 0', textAlign: 'right', fontWeight: '700', color: '#16a34a' }}>
                      $0.00 (Waived)
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Total Settlement Box */}
              <div
                style={{
                  borderTop: '2px solid #e2e8f0',
                  paddingTop: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '20px',
                }}
              >
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    Payment Method: <strong>{selectedBillForReceipt.paymentMethod || 'CASH'}</strong>
                  </div>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                    Authorized Front-Desk Cashier
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>Total Paid</div>
                  <div style={{ fontSize: '22px', fontWeight: '900', color: '#0f172a' }}>
                    ${(selectedBillForReceipt.totalAmount || 0).toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Footer Stamp / Notice */}
              <div
                style={{
                  background: '#f8fafc',
                  padding: '10px 14px',
                  borderRadius: '6px',
                  textAlign: 'center',
                  fontSize: '11px',
                  color: '#64748b',
                }}
              >
                Thank you for choosing MediSphere Healthcare. Keep this receipt for your personal health accounts and insurance claims.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BillingCoordinationPage;
