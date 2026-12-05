import React, { useState, useEffect, useCallback } from 'react';
import doctorService from '../../services/doctorService';

export const DoctorConsultationsPage = () => {
  const [consultations, setConsultations] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // New Consultation Form
  const [showNewForm, setShowNewForm] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [formData, setFormData] = useState({
    chiefComplaint: '',
    symptoms: '',
    diagnosis: '',
    clinicalNotes: '',
    treatmentPlan: '',
    followUpInstructions: '',
    status: 'COMPLETED',
  });
  const [submitting, setSubmitting] = useState(false);

  // Selected consultation for view modal
  const [viewConsultation, setViewConsultation] = useState(null);

  const fetchConsultations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await doctorService.getConsultations({ search });
      setConsultations(data || []);
    } catch (err) {
      console.error('Failed to load consultations:', err);
      setError('Could not retrieve consultation records.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  const loadPatients = async () => {
    try {
      const list = await doctorService.getAssignedPatients();
      setPatients(list || []);
      if (list && list.length > 0 && !selectedPatientId) {
        setSelectedPatientId(list[0].id);
      }
    } catch (err) {
      console.warn('Could not fetch patients for consultation:', err);
    }
  };

  useEffect(() => {
    fetchConsultations();
    loadPatients();
  }, [fetchConsultations]);

  const handleCreateConsultation = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) {
      alert('Please select a patient.');
      return;
    }
    if (!formData.diagnosis.trim()) {
      alert('Diagnosis is required.');
      return;
    }
    setSubmitting(true);
    try {
      await doctorService.saveConsultation({
        patientId: selectedPatientId,
        ...formData,
      });
      setShowNewForm(false);
      setFormData({
        chiefComplaint: '',
        symptoms: '',
        diagnosis: '',
        clinicalNotes: '',
        treatmentPlan: '',
        followUpInstructions: '',
        status: 'COMPLETED',
      });
      await fetchConsultations();
    } catch (err) {
      console.error('Failed to save consultation:', err);
      alert('Could not save consultation: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Page Header */}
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
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Consultation Management
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Record diagnoses, clinical observations, therapeutic care plans, and follow-up directives.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#0d9488',
            color: '#ffffff',
            fontSize: '0.85rem',
            fontWeight: 600,
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>Record New Consultation</span>
        </button>
      </div>

      {/* New Consultation Slide-Down / Modal Form */}
      {showNewForm && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #ccfbf1',
            padding: '1.5rem',
            boxShadow: '0 4px 12px rgba(13, 148, 136, 0.08)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              New Clinical Consultation Record
            </h2>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '1.25rem', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleCreateConsultation} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Patient Selector */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                Select Patient *
              </label>
              <select
                required
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  backgroundColor: '#ffffff',
                }}
              >
                {patients.length === 0 ? (
                  <option value="">No registered patients available</option>
                ) : (
                  patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.patientCode}) • Blood: {p.bloodGroup || 'N/A'}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Chief Complaint
                </label>
                <input
                  type="text"
                  value={formData.chiefComplaint}
                  onChange={(e) => setFormData({ ...formData, chiefComplaint: e.target.value })}
                  placeholder="Primary complaint described by patient..."
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Clinical Diagnosis *
                </label>
                <input
                  type="text"
                  required
                  value={formData.diagnosis}
                  onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                  placeholder="e.g. Type 2 Diabetes Mellitus (E11.9)"
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                Symptoms & Physical Findings
              </label>
              <textarea
                rows="2"
                value={formData.symptoms}
                onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                placeholder="Physical examination notes, blood pressure, heart rate, observed symptoms..."
                style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                Treatment Plan
              </label>
              <textarea
                rows="2"
                value={formData.treatmentPlan}
                onChange={(e) => setFormData({ ...formData, treatmentPlan: e.target.value })}
                placeholder="Prescribed therapy, medication regimen, clinical advice..."
                style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                Follow-up Instructions
              </label>
              <input
                type="text"
                value={formData.followUpInstructions}
                onChange={(e) => setFormData({ ...formData, followUpInstructions: e.target.value })}
                placeholder="e.g. Schedule review in 2 weeks or if symptoms worsen."
                style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                style={{ padding: '0.5rem 1rem', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                style={{ padding: '0.5rem 1.25rem', backgroundColor: '#0d9488', border: 'none', borderRadius: '8px', color: '#ffffff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
              >
                {submitting ? 'Saving...' : 'Save Consultation'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          padding: '1rem 1.25rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <div style={{ flex: 1, position: 'relative' }}>
          <input
            type="text"
            placeholder="Search consultations by patient, diagnosis, or chief complaint..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            style={{
              padding: '0.45rem 0.75rem',
              background: 'none',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '0.8rem',
              color: '#64748b',
              cursor: 'pointer',
            }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Consultations List */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          overflow: 'hidden',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '0.85rem 1.25rem' }}>Date</th>
                <th style={{ padding: '0.85rem 1rem' }}>Patient Name</th>
                <th style={{ padding: '0.85rem 1rem' }}>Diagnosis</th>
                <th style={{ padding: '0.85rem 1rem' }}>Chief Complaint</th>
                <th style={{ padding: '0.85rem 1rem' }}>Treatment Plan</th>
                <th style={{ padding: '0.85rem 1.25rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading consultation records...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="6" style={{ padding: '3rem', textAlign: 'center', color: '#dc2626' }}>
                    {error}
                  </td>
                </tr>
              ) : consultations.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: '#64748b' }}>
                    No consultations recorded matching your search.
                  </td>
                </tr>
              ) : (
                consultations.map((c) => (
                  <tr
                    key={c.id}
                    style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.1s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
                  >
                    <td style={{ padding: '1rem 1.25rem', color: '#0f172a', fontWeight: 600 }}>
                      {new Date(c.consultationDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>

                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{c.patientName}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{c.patientCode}</div>
                    </td>

                    <td style={{ padding: '1rem' }}>
                      <span style={{ fontWeight: 700, color: '#0d9488' }}>{c.diagnosis}</span>
                    </td>

                    <td style={{ padding: '1rem', color: '#475569', maxWidth: '200px' }}>
                      {c.chiefComplaint || <span style={{ color: '#94a3b8' }}>Routine follow-up</span>}
                    </td>

                    <td style={{ padding: '1rem', color: '#475569', maxWidth: '240px' }}>
                      {c.treatmentPlan || <span style={{ color: '#94a3b8' }}>Observation</span>}
                    </td>

                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => setViewConsultation(c)}
                        style={{
                          padding: '0.35rem 0.75rem',
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        View Full Notes
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Consultation Modal */}
      {viewConsultation && (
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
            padding: '1rem',
          }}
        >
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', maxWidth: '580px', width: '100%', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Consultation Record
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  Patient: {viewConsultation.patientName} ({viewConsultation.patientCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewConsultation(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '1.25rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.85rem' }}>
              <div>
                <strong>Diagnosis:</strong>
                <div style={{ color: '#0d9488', fontWeight: 700, marginTop: '0.2rem' }}>{viewConsultation.diagnosis}</div>
              </div>
              <div>
                <strong>Chief Complaint:</strong>
                <div style={{ color: '#334155', marginTop: '0.2rem' }}>{viewConsultation.chiefComplaint || 'None recorded'}</div>
              </div>
              <div>
                <strong>Symptoms & Findings:</strong>
                <div style={{ color: '#334155', marginTop: '0.2rem' }}>{viewConsultation.symptoms || 'None recorded'}</div>
              </div>
              <div>
                <strong>Treatment Plan:</strong>
                <div style={{ color: '#334155', marginTop: '0.2rem' }}>{viewConsultation.treatmentPlan || 'None recorded'}</div>
              </div>
              <div>
                <strong>Follow-Up Instructions:</strong>
                <div style={{ color: '#334155', marginTop: '0.2rem' }}>{viewConsultation.followUpInstructions || 'Standard review'}</div>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setViewConsultation(null)}
                style={{ padding: '0.45rem 1rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorConsultationsPage;

