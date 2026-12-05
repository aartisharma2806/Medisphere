import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import laboratoryService from '../../services/laboratoryService';

export const LabProfilePage = () => {
  const { user, profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    staffId: '',
    department: '',
    notes: '',
    role: '',
    isActive: true,
  });

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const data = await laboratoryService.getProfile();
        if (data) {
          const splitName = (data.fullName || '').trim().split(/\s+/);
          const resolvedFirst = data.firstName || splitName[0] || profile?.firstName || '';
          const resolvedLast = data.lastName ?? (splitName.length > 1 ? splitName.slice(1).join(' ') : (profile?.lastName || ''));
          setForm({
            firstName: resolvedFirst,
            lastName: resolvedLast,
            email: data.email || profile?.email || user?.email || '',
            phoneNumber: data.phoneNumber || '',
            staffId: data.staffId || '',
            department: data.department || 'Hematology & Clinical Biochemistry',
            notes: data.notes || '',
            role: data.role || 'LABORATORY_STAFF',
            isActive: data.isActive !== undefined ? data.isActive : true,
          });
        }
      } catch (err) {
        console.error('Could not fetch lab profile from backend:', err);
        setErrorMsg(
          err?.response?.data?.message ||
            'Unable to load laboratory staff profile. Please verify your staff assignment with administration.'
        );
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [profile, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');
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
      setSuccessMsg('Laboratory technician profile settings saved successfully.');
    } catch (err) {
      console.error('Failed to update lab profile:', err);
      setErrorMsg(err?.response?.data?.message || 'Error saving profile changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: '920px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Title Bar */}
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
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '12px',
              backgroundColor: '#0d9488',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '1.25rem',
            }}
          >
            {form.firstName[0] || 'L'}{form.lastName[0] || 'T'}
          </div>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {`${form.firstName} ${form.lastName}`.trim() || 'Laboratory Staff'}
            </h1>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
              Diagnostic Specialist • {form.department || 'Unassigned Unit'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            style={{
              padding: '0.4rem 0.85rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 700,
              backgroundColor: form.isActive ? '#f0fdf4' : '#fef2f2',
              color: form.isActive ? '#15803d' : '#b91c1c',
              border: form.isActive ? '1px solid #bbf7d0' : '1px solid #fecaca',
            }}
          >
            {form.isActive ? '● ACTIVE STAFF ACCOUNT' : '○ INACTIVE ACCOUNT'}
          </span>
        </div>
      </div>

      {successMsg && (
        <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', color: '#15803d', fontSize: '0.875rem' }}>
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c', fontSize: '0.875rem' }}>
          {errorMsg}
        </div>
      )}

      {/* Main Form Card */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1.75rem 2rem',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
        }}
      >
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '1.25rem' }}>
          Staff Credentials & Diagnostic Assignment
        </h2>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading profile settings...</div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  First Name
                </label>
                <input
                  type="text"
                  required
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Last Name
                </label>
                <input
                  type="text"
                  required
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Work Email (Hospital Login)
                </label>
                <input
                  type="email"
                  disabled
                  value={form.email}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    backgroundColor: '#f1f5f9',
                    color: '#64748b',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Contact Phone Number
                </label>
                <input
                  type="text"
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Staff Badge ID
                </label>
                <input
                  type="text"
                  disabled
                  value={form.staffId}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    backgroundColor: '#f1f5f9',
                    fontFamily: 'monospace',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Assigned Diagnostic Unit *
                </label>
                <select
                  required
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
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
                  <option value="">Select Diagnostic Unit</option>
                  <option value="Hematology & Clinical Biochemistry">Hematology & Clinical Biochemistry</option>
                  <option value="Microbiology & Serology">Microbiology & Serology</option>
                  <option value="Histopathology & Cytology">Histopathology & Cytology</option>
                  <option value="Transfusion Medicine & Blood Bank">Transfusion Medicine & Blood Bank</option>
                  <option value="Molecular Diagnostics">Molecular Diagnostics</option>
                  {form.department &&
                    ![
                      'Hematology & Clinical Biochemistry',
                      'Microbiology & Serology',
                      'Histopathology & Cytology',
                      'Transfusion Medicine & Blood Bank',
                      'Molecular Diagnostics',
                    ].includes(form.department) && (
                      <option value={form.department}>{form.department}</option>
                    )}
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                Laboratory Operational Notes
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Shift schedule preferences, analyzer certifications, or handover notes..."
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.875rem',
                  resize: 'vertical',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  padding: '0.65rem 1.5rem',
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
                {saving ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Accreditations & Certifications Info */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1.5rem 2rem',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
        }}
      >
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.75rem' }}>
          Diagnostic Accreditations & Quality Standards
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>CLIA Certified Laboratory</div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>Registration: #99D2084712</div>
          </div>
          <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>CAP Accredited Program</div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>College of American Pathologists</div>
          </div>
          <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>ISO 15189 Compliant</div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>Medical Laboratories Competence</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LabProfilePage;

