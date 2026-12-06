import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import laboratoryService from '../../services/laboratoryService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import ToastBanner from '../../components/common/ToastBanner';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { ShieldCheckIcon, FlaskIcon } from '../../components/common/Icons';

const LAB_UNITS = [
  'Hematology & Clinical Biochemistry',
  'Microbiology & Serology',
  'Histopathology & Cytology',
  'Transfusion Medicine & Blood Bank',
  'Molecular Diagnostics',
];

export const LabProfilePage = () => {
  const { user, profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    staffId: '',
    department: '',
    notes: '',
    role: 'LABORATORY_STAFF',
    isActive: true,
  });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await laboratoryService.getProfile();
      if (data) {
        const splitName = (data.fullName || '').trim().split(/\s+/);
        const resolvedFirst = data.firstName || splitName[0] || profile?.firstName || '';
        const resolvedLast =
          data.lastName ??
          (splitName.length > 1 ? splitName.slice(1).join(' ') : profile?.lastName || '');
        setForm({
          firstName: resolvedFirst,
          lastName: resolvedLast,
          email: data.email || profile?.email || user?.email || '',
          phoneNumber: data.phoneNumber || '',
          staffId: data.staffId || '',
          department: data.department || LAB_UNITS[0],
          notes: data.notes || '',
          role: data.role || 'LABORATORY_STAFF',
          isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
        });
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Unable to load laboratory staff profile. Verify your assignment with administration.'
      );
    } finally {
      setLoading(false);
    }
  }, [profile, user]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        fullName: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
        phoneNumber: form.phoneNumber.trim(),
        department: form.department.trim(),
        notes: form.notes.trim(),
      };
      const updated = await laboratoryService.updateProfile(payload);
      if (updated) {
        setForm((prev) => ({
          ...prev,
          firstName: updated.firstName || prev.firstName,
          lastName: updated.lastName ?? prev.lastName,
          phoneNumber: updated.phoneNumber ?? prev.phoneNumber,
          staffId: updated.staffId || prev.staffId,
          department: updated.department || prev.department,
          notes: updated.notes ?? prev.notes,
          role: updated.role || prev.role,
          isActive: updated.isActive !== undefined ? updated.isActive : prev.isActive,
        }));
      }
      setToast({
        type: 'success',
        title: 'Profile Updated',
        message: 'Laboratory technician profile settings saved successfully.',
      });
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: err?.response?.data?.message || 'Error saving profile changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div>
        <PageHeader title="Lab Profile & Settings" subtitle="Manage technician credentials and diagnostic unit assignments." />
        <DashboardSkeleton cards={2} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader title="Lab Profile & Settings" subtitle="Manage technician credentials and diagnostic unit assignments." />
        <ErrorState message={error} onRetry={loadProfile} />
      </div>
    );
  }

  const fullName = `${form.firstName} ${form.lastName}`.trim() || 'Diagnostic Specialist';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div>
      <PageHeader
        title="Laboratory Staff Profile"
        subtitle="Manage technician contact metadata, laboratory division, and quality accreditation info."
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

      <div className="ms-grid-asymmetric">
        <Card title="Technician Settings" subtitle="Changes update your laboratory sign-off display and roster entry.">
          <form onSubmit={handleSubmit}>
            <fieldset disabled={saving} style={{ border: 'none', padding: 0, margin: 0 }}>
              <div className="ms-form-grid-2" style={{ marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="lab-fn" className="form-label">First Name</label>
                  <input
                    id="lab-fn"
                    type="text"
                    className="form-input"
                    required
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="lab-ln" className="form-label">Last Name</label>
                  <input
                    id="lab-ln"
                    type="text"
                    className="form-input"
                    required
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  />
                </div>
              </div>

              <div className="ms-form-grid-2" style={{ marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="lab-phone" className="form-label">Contact Phone</label>
                  <input
                    id="lab-phone"
                    type="tel"
                    className="form-input"
                    value={form.phoneNumber}
                    onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="lab-dept" className="form-label">Diagnostic Unit / Lab Division</label>
                  <select
                    id="lab-dept"
                    className="form-select"
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  >
                    <option value="">Select Diagnostic Unit</option>
                    {LAB_UNITS.map((unit) => (
                      <option key={unit} value={unit}>{unit}</option>
                    ))}
                    {form.department && !LAB_UNITS.includes(form.department) && (
                      <option value={form.department}>{form.department}</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="lab-notes" className="form-label">Operational &amp; Instrument Notes</label>
                <textarea
                  id="lab-notes"
                  rows="3"
                  className="form-textarea"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Shift schedule, analyzer certifications, or clinical bench notes..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <Button type="submit" variant="primary" loading={saving}>
                  Save Profile Changes
                </Button>
              </div>
            </fieldset>
          </form>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <Card title="Staff Credentials">
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: 'var(--radius-full)',
                  background: 'linear-gradient(135deg, var(--navy-900) 0%, var(--primary-700) 100%)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.2rem',
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {initials || 'LB'}
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  {fullName}
                </h3>
                <p style={{ margin: '0.2rem 0 0.45rem', fontSize: '0.82rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                  {form.email}
                </p>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <StatusBadge status={form.role} />
                  <StatusBadge status={form.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '0.85rem', fontSize: '0.84rem', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Assigned Staff ID</span>
              <code style={{ fontWeight: 700, color: 'var(--text-main)' }}>{form.staffId || 'Assigned'}</code>
            </div>
          </Card>

          <Card title="Quality & Accreditation">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.84rem' }}>
              <div style={{ padding: '0.8rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
                <ShieldCheckIcon size={18} style={{ color: 'var(--primary-700)', flexShrink: 0, marginTop: '1px' }} />
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>CLIA &amp; CAP Diagnostic Standards</div>
                  <div style={{ color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                    Clinical laboratory specimen handling and finalized diagnostic reporting protocols enabled.
                  </div>
                </div>
              </div>

              <div style={{ padding: '0.8rem', backgroundColor: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
                <FlaskIcon size={18} style={{ color: 'var(--navy-900)', flexShrink: 0, marginTop: '1px' }} />
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>Division Scope</div>
                  <div style={{ color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                    {form.department || LAB_UNITS[0]}
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LabProfilePage;
