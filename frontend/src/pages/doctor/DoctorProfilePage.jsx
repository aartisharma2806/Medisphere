import React, { useState, useEffect, useCallback } from 'react';
import { doctorService } from '../../services/doctorService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import ToastBanner from '../../components/common/ToastBanner';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { UserIcon, ShieldCheckIcon } from '../../components/common/Icons';
import { formatCurrency } from '../../utils/formatters';

const DoctorProfilePage = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [formData, setFormData] = useState({
    fullName: '',
    specialization: '',
    qualification: '',
    phoneNumber: '',
    consultationFee: '',
    biography: '',
    isAvailable: true,
  });

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await doctorService.getProfile();
      setProfile(data);
      setFormData({
        fullName: data?.fullName || '',
        specialization: data?.specialization || '',
        qualification: data?.qualification || '',
        phoneNumber: data?.phoneNumber || '',
        consultationFee: data?.consultationFee ?? '',
        biography: data?.biography || '',
        isAvailable: data?.isAvailable ?? true,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load practitioner profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const payload = {
        ...formData,
        consultationFee:
          formData.consultationFee === '' || formData.consultationFee === null
            ? null
            : Number(formData.consultationFee),
      };
      const updated = await doctorService.updateProfile(payload);
      setProfile((prev) => ({ ...prev, ...(updated || payload) }));
      setToast({
        type: 'success',
        title: 'Profile Saved',
        message: 'Your practitioner credentials and consultation availability have been updated.',
      });
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: err.response?.data?.message || 'Unable to save profile updates.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div>
        <PageHeader title="Doctor Profile & Settings" subtitle="Manage your medical credentials, specialty bio, and availability." />
        <DashboardSkeleton cards={2} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader title="Doctor Profile & Settings" subtitle="Manage your medical credentials, specialty bio, and availability." />
        <ErrorState message={error} onRetry={fetchProfile} />
      </div>
    );
  }

  const initials = (formData.fullName || profile?.fullName || 'DR')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div>
      <PageHeader
        title="Doctor Profile & Settings"
        subtitle="Update your practitioner biography, consultation fee, and active duty availability."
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
        {/* Practitioner Edit Form */}
        <Card title="Clinical Practice Details" subtitle="Changes reflect across patient booking and receptionist allocation directories.">
          <form onSubmit={handleSubmit}>
            <fieldset disabled={saving} style={{ border: 'none', padding: 0, margin: 0 }}>
              <div className="ms-form-grid-2" style={{ marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="doc-prof-name" className="form-label">Full Name</label>
                  <input
                    id="doc-prof-name"
                    type="text"
                    className="form-input"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="doc-prof-phone" className="form-label">Contact Phone</label>
                  <input
                    id="doc-prof-phone"
                    type="tel"
                    className="form-input"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  />
                </div>
              </div>

              <div className="ms-form-grid-2" style={{ marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="doc-prof-spec" className="form-label">Medical Specialization</label>
                  <input
                    id="doc-prof-spec"
                    type="text"
                    className="form-input"
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="doc-prof-qual" className="form-label">Qualifications & Degrees</label>
                  <input
                    id="doc-prof-qual"
                    type="text"
                    className="form-input"
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  />
                </div>
              </div>

              <div className="ms-form-grid-2" style={{ marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="doc-prof-fee" className="form-label">Consultation Fee (INR)</label>
                  <input
                    id="doc-prof-fee"
                    type="number"
                    min="0"
                    step="50"
                    className="form-input"
                    value={formData.consultationFee}
                    onChange={(e) => setFormData({ ...formData, consultationFee: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <span className="form-label">Intake Availability</span>
                  <label
                    htmlFor="doc-prof-avail"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.65rem',
                      padding: '0.6rem 0.85rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      backgroundColor: formData.isAvailable ? '#F0FDFA' : 'var(--bg-subtle)',
                      cursor: 'pointer',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      color: 'var(--text-main)',
                    }}
                  >
                    <input
                      id="doc-prof-avail"
                      type="checkbox"
                      checked={Boolean(formData.isAvailable)}
                      onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
                    />
                    {formData.isAvailable ? 'Available for Appointments' : 'Currently Unavailable'}
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="doc-prof-bio" className="form-label">
                  Practitioner Biography & Clinical Focus
                </label>
                <textarea
                  id="doc-prof-bio"
                  rows="4"
                  className="form-textarea"
                  value={formData.biography}
                  onChange={(e) => setFormData({ ...formData, biography: e.target.value })}
                  placeholder="Brief summary of clinical background, specialized procedures, and patient care approach..."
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

        {/* Credential & Summary Card */}
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingBottom: '1.25rem', borderBottom: '1px solid var(--border-light)' }}>
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: 'var(--radius-full)',
                background: 'linear-gradient(135deg, var(--navy-900) 0%, var(--primary-700) 100%)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.35rem',
                fontWeight: 800,
                marginBottom: '0.85rem',
              }}
            >
              {initials}
            </div>
            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: 'var(--text-main)' }}>
              {formData.fullName || 'Practitioner'}
            </h3>
            <p style={{ margin: '0.2rem 0 0.65rem', fontSize: '0.85rem', color: 'var(--primary-700)', fontWeight: 600 }}>
              {formData.specialization || 'Medical Practitioner'}
            </p>
            <StatusBadge status={formData.isAvailable ? 'ACTIVE' : 'INACTIVE'} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', paddingTop: '1.25rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <UserIcon size={14} /> Account Email
              </span>
              <span style={{ fontWeight: 600, color: 'var(--text-main)', wordBreak: 'break-all', textAlign: 'right' }}>
                {profile?.email || 'Not set'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <ShieldCheckIcon size={14} /> Medical License
              </span>
              <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                {profile?.licenseNumber || 'Verified on file'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Consultation Fee</span>
              <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                {formData.consultationFee !== '' && formData.consultationFee !== null
                  ? formatCurrency(formData.consultationFee)
                  : 'Standard'}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DoctorProfilePage;
