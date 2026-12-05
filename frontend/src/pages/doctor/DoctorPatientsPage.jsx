import React, { useState, useEffect, useCallback } from 'react';
import doctorService from '../../services/doctorService';

export const DoctorPatientsPage = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Selected patient for medical record modal
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patientDetails, setPatientDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Quick Consultation modal
  const [consultPatient, setConsultPatient] = useState(null);
  const [consultForm, setConsultForm] = useState({
    chiefComplaint: '',
    symptoms: '',
    diagnosis: '',
    clinicalNotes: '',
    treatmentPlan: '',
    followUpInstructions: '',
    status: 'COMPLETED',
  });
  const [savingConsult, setSavingConsult] = useState(false);

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await doctorService.getAssignedPatients(search);
      setPatients(data || []);
    } catch (err) {
      console.error('Failed to fetch assigned patients:', err);
      setError('Could not retrieve patient directory. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const handleOpenRecord = async (patientId) => {
    setSelectedPatientId(patientId);
    setLoadingDetails(true);
    try {
      const details = await doctorService.getPatientDetails(patientId);
      setPatientDetails(details);
    } catch (err) {
      console.error('Failed to load patient record:', err);
      alert('Could not load patient medical record.');
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleStartConsultation = (patient) => {
    setConsultPatient(patient);
    setConsultForm({
      chiefComplaint: '',
      symptoms: '',
      diagnosis: '',
      clinicalNotes: '',
      treatmentPlan: '',
      followUpInstructions: 'Return in 7 days if symptoms persist.',
      status: 'COMPLETED',
    });
  };

  const handleSaveConsultation = async (e) => {
    e.preventDefault();
    if (!consultForm.diagnosis.trim()) {
      alert('Please enter a clinical diagnosis.');
      return;
    }
    setSavingConsult(true);
    try {
      await doctorService.saveConsultation({
        patientId: consultPatient.id,
        ...consultForm,
      });
      setConsultPatient(null);
      await fetchPatients();
      if (selectedPatientId === consultPatient.id) {
        handleOpenRecord(selectedPatientId);
      }
    } catch (err) {
      console.error('Failed to record consultation:', err);
      alert('Could not save consultation: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingConsult(false);
    }
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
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
            My Patients Directory
          </h1>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Clinical patient records assigned to or examined by you.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={fetchPatients}
            style={{
              padding: '0.45rem 0.85rem',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: '#475569',
              cursor: 'pointer',
            }}
          >
            Refresh Directory
          </button>
        </div>
      </div>

      {/* Search Input */}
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
            placeholder="Search patient by name, code (PAT-...), phone, or email..."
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

      {/* Patient Directory Table */}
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
                <th style={{ padding: '0.85rem 1.25rem' }}>Patient Code</th>
                <th style={{ padding: '0.85rem 1rem' }}>Patient Name</th>
                <th style={{ padding: '0.85rem 1rem' }}>Age / Gender</th>
                <th style={{ padding: '0.85rem 1rem' }}>Blood Group</th>
                <th style={{ padding: '0.85rem 1rem' }}>Known Allergies</th>
                <th style={{ padding: '0.85rem 1rem' }}>Total Visits</th>
                <th style={{ padding: '0.85rem 1.25rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading your patient registry...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: '#dc2626' }}>
                    {error}
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: '#64748b' }}>
                    No assigned patients found matching "{search}".
                  </td>
                </tr>
              ) : (
                patients.map((p) => (
                  <tr
                    key={p.id}
                    style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.1s ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
                  >
                    <td style={{ padding: '1rem 1.25rem', fontWeight: 700, color: '#0f172a' }}>
                      <span style={{ backgroundColor: '#f1f5f9', padding: '3px 8px', borderRadius: '4px', fontSize: '0.78rem' }}>
                        {p.patientCode}
                      </span>
                    </td>

                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{p.fullName}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{p.phoneNumber || p.email || 'No contact'}</div>
                    </td>

                    <td style={{ padding: '1rem', color: '#475569' }}>
                      {p.age ? `${p.age} yrs` : 'N/A'} • {p.gender || 'Unknown'}
                    </td>

                    <td style={{ padding: '1rem' }}>
                      {p.bloodGroup ? (
                        <span style={{ fontWeight: 700, color: '#dc2626', backgroundColor: '#fef2f2', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem' }}>
                          {p.bloodGroup}
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>Unknown</span>
                      )}
                    </td>

                    <td style={{ padding: '1rem', maxWidth: '200px', color: '#475569' }}>
                      {p.knownAllergies ? (
                        <span style={{ color: '#d97706', fontWeight: 500 }}>{p.knownAllergies}</span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>None noted</span>
                      )}
                    </td>

                    <td style={{ padding: '1rem', fontWeight: 600, color: '#0f172a' }}>
                      {p.totalConsultations} encounter(s)
                    </td>

                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={() => handleStartConsultation(p)}
                          style={{
                            padding: '0.35rem 0.75rem',
                            backgroundColor: '#0d9488',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          + Consult
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenRecord(p.id)}
                          style={{
                            padding: '0.35rem 0.75rem',
                            backgroundColor: '#f8fafc',
                            color: '#475569',
                            border: '1px solid #e2e8f0',
                            borderRadius: '6px',
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                          }}
                        >
                          Medical Record
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comprehensive Medical Record Modal */}
      {selectedPatientId && (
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
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              maxWidth: '840px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            {/* Modal Header */}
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
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Patient Clinical Record & History
                </h3>
                {patientDetails && (
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                    {patientDetails.patient?.fullName} • Code: {patientDetails.patient?.patientCode} • Blood: {patientDetails.patient?.bloodGroup || 'N/A'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedPatientId(null);
                  setPatientDetails(null);
                }}
                style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '1.25rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem' }}>
              {loadingDetails ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                  Loading patient medical encounters...
                </div>
              ) : !patientDetails ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: '#dc2626' }}>
                  Failed to load patient history.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Patient Clinical Info Card */}
                  <div
                    style={{
                      padding: '1rem',
                      borderRadius: '8px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '0.75rem',
                      fontSize: '0.825rem',
                    }}
                  >
                    <div><strong>Gender:</strong> {patientDetails.patient?.gender}</div>
                    <div><strong>Age:</strong> {patientDetails.patient?.age ? `${patientDetails.patient.age} yrs` : 'N/A'}</div>
                    <div><strong>Blood Group:</strong> {patientDetails.patient?.bloodGroup || 'Unknown'}</div>
                    <div><strong>Allergies:</strong> {patientDetails.patient?.knownAllergies || 'None'}</div>
                    <div><strong>Emergency Contact:</strong> {patientDetails.patient?.emergencyContactName || 'N/A'}</div>
                    <div><strong>Emergency Phone:</strong> {patientDetails.patient?.emergencyContactPhone || 'N/A'}</div>
                  </div>

                  {/* Section 1: Past Consultations */}
                  <div>
                    <h4 style={{ fontSize: '0.925rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                      Clinical Consultations ({patientDetails.consultations?.length || 0})
                    </h4>
                    {!patientDetails.consultations || patientDetails.consultations.length === 0 ? (
                      <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', color: '#64748b', fontSize: '0.8rem' }}>
                        No past consultations recorded with this doctor.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {patientDetails.consultations.map((c) => (
                          <div key={c.id} style={{ padding: '0.75rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.825rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#0f172a' }}>
                              <span>Diagnosis: {c.diagnosis}</span>
                              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                {new Date(c.consultationDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                            </div>
                            {c.chiefComplaint && <div style={{ color: '#475569', marginTop: '0.2rem' }}><strong>Complaint:</strong> {c.chiefComplaint}</div>}
                            {c.treatmentPlan && <div style={{ color: '#0d9488', marginTop: '0.15rem' }}><strong>Plan:</strong> {c.treatmentPlan}</div>}
                            {c.followUpInstructions && <div style={{ color: '#64748b', marginTop: '0.15rem' }}><strong>Follow-up:</strong> {c.followUpInstructions}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 2: Prescriptions */}
                  <div>
                    <h4 style={{ fontSize: '0.925rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                      Prescriptions ({patientDetails.prescriptions?.length || 0})
                    </h4>
                    {!patientDetails.prescriptions || patientDetails.prescriptions.length === 0 ? (
                      <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', color: '#64748b', fontSize: '0.8rem' }}>
                        No medication prescriptions issued yet.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {patientDetails.prescriptions.map((pr) => (
                          <div key={pr.id} style={{ padding: '0.75rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.825rem', display: 'flex', justifyContent: 'space-between' }}>
                            <div>
                              <div style={{ fontWeight: 700, color: '#0f172a' }}>{pr.medicationName} ({pr.dosage})</div>
                              <div style={{ color: '#64748b', fontSize: '0.75rem' }}>{pr.frequency} • {pr.duration} • {pr.instructions}</div>
                            </div>
                            <div style={{ textAlign: 'right', fontSize: '0.72rem', color: '#64748b' }}>
                              {new Date(pr.prescribedAt).toLocaleDateString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 3: Diagnostic Lab Reports */}
                  <div>
                    <h4 style={{ fontSize: '0.925rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                      Diagnostic Lab Reports ({patientDetails.labReports?.length || 0})
                    </h4>
                    {!patientDetails.labReports || patientDetails.labReports.length === 0 ? (
                      <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', color: '#64748b', fontSize: '0.8rem' }}>
                        No laboratory reports on file.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {patientDetails.labReports.map((l) => (
                          <div key={l.id} style={{ padding: '0.75rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.825rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                              <span>{l.testName} ({l.category})</span>
                              <span style={{ color: l.status === 'COMPLETED' ? '#16a34a' : '#d97706' }}>{l.status}</span>
                            </div>
                            {l.resultSummary && <div style={{ color: '#0d9488', marginTop: '0.2rem' }}>Result: {l.resultSummary}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #e2e8f0', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => {
                  setSelectedPatientId(null);
                  setPatientDetails(null);
                }}
                style={{ padding: '0.5rem 1.25rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Consultation Modal */}
      {consultPatient && (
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
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', maxWidth: '640px', width: '100%', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>
                Start Consultation for {consultPatient.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setConsultPatient(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '1.25rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveConsultation} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>Chief Complaint</label>
                <input
                  type="text"
                  value={consultForm.chiefComplaint}
                  onChange={(e) => setConsultForm({ ...consultForm, chiefComplaint: e.target.value })}
                  placeholder="Primary reason for examination..."
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>Clinical Diagnosis *</label>
                <input
                  type="text"
                  required
                  value={consultForm.diagnosis}
                  onChange={(e) => setConsultForm({ ...consultForm, diagnosis: e.target.value })}
                  placeholder="e.g. Hypertension stage 1..."
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>Treatment Plan</label>
                <textarea
                  rows="2"
                  value={consultForm.treatmentPlan}
                  onChange={(e) => setConsultForm({ ...consultForm, treatmentPlan: e.target.value })}
                  placeholder="Medications, lifestyle changes, dietary recommendations..."
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>Follow-up Instructions</label>
                <input
                  type="text"
                  value={consultForm.followUpInstructions}
                  onChange={(e) => setConsultForm({ ...consultForm, followUpInstructions: e.target.value })}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setConsultPatient(null)}
                  style={{ padding: '0.5rem 1rem', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingConsult}
                  style={{ padding: '0.5rem 1.25rem', backgroundColor: '#0d9488', border: 'none', borderRadius: '6px', color: '#ffffff', fontWeight: 600, cursor: 'pointer' }}
                >
                  {savingConsult ? 'Recording...' : 'Record Consultation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorPatientsPage;

