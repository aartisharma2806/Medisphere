import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import receptionistService from '../../services/receptionistService';

export const PatientManagementPage = () => {
  const navigate = useNavigate();

  const [patients, setPatients] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Edit Modal State
  const [editingPatient, setEditingPatient] = useState(null);
  const [editFormData, setEditFormData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: 'Male',
    phoneNumber: '',
    email: '',
    bloodGroup: '',
    addressLine: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    knownAllergies: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  // View Details Modal State
  const [viewingPatient, setViewingPatient] = useState(null);

  // Appointment History Modal State
  const [historyPatient, setHistoryPatient] = useState(null);
  const [patientAppointments, setPatientAppointments] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchPatients = async (query = '') => {
    setLoading(true);
    setError(null);
    try {
      const data = await receptionistService.searchPatients(query);
      setPatients(data);
    } catch (err) {
      console.error('[MediSphere] Failed to fetch patients:', err);
      setError(err.response?.data?.message || err.message || 'Unable to load patients.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients(searchQuery);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchPatients(searchQuery);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    fetchPatients('');
  };

  const openEditModal = (patient) => {
    setEditingPatient(patient);
    setEditError('');
    setEditSuccess('');
    setEditFormData({
      firstName: patient.firstName || '',
      lastName: patient.lastName || '',
      dateOfBirth: patient.dateOfBirth || '',
      gender: patient.gender || 'Male',
      phoneNumber: patient.phoneNumber || '',
      email: patient.email && !patient.email.endsWith('@patient.medisphere.local') ? patient.email : '',
      bloodGroup: patient.bloodGroup || '',
      addressLine: patient.addressLine || '',
      emergencyContactName: patient.emergencyContactName || '',
      emergencyContactPhone: patient.emergencyContactPhone || '',
      knownAllergies: patient.knownAllergies || '',
    });
  };

  const closeEditModal = () => {
    setEditingPatient(null);
  };

  const openHistoryModal = async (patient) => {
    setHistoryPatient(patient);
    setLoadingHistory(true);
    setPatientAppointments([]);
    try {
      const data = await receptionistService.getAppointments({
        search: patient.patientCode,
      });
      setPatientAppointments(data || []);
    } catch (err) {
      console.warn('Could not fetch appointment history for patient:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    setEditError('');
    setEditSuccess('');

    try {
      const updated = await receptionistService.updatePatientDemographics(editingPatient.id, {
        firstName: editFormData.firstName.trim(),
        lastName: editFormData.lastName.trim(),
        dateOfBirth: editFormData.dateOfBirth,
        gender: editFormData.gender,
        phoneNumber: editFormData.phoneNumber.trim(),
        email: editFormData.email.trim() || null,
        bloodGroup: editFormData.bloodGroup || null,
        addressLine: editFormData.addressLine.trim() || null,
        emergencyContactName: editFormData.emergencyContactName.trim() || null,
        emergencyContactPhone: editFormData.emergencyContactPhone.trim() || null,
        knownAllergies: editFormData.knownAllergies.trim() || null,
      });

      setEditSuccess('Demographics updated successfully!');
      setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setTimeout(() => {
        closeEditModal();
      }, 1200);
    } catch (err) {
      console.error('[MediSphere] Demographic update failed:', err);
      setEditError(err.response?.data?.message || err.message || 'Failed to update demographics.');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        backgroundColor: 'var(--bg-surface)',
        padding: '1.5rem 2rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <Link to="/receptionist/dashboard" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Reception Desk
            </Link>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>/</span>
            <span style={{ color: 'var(--primary-600)', fontSize: '0.85rem', fontWeight: 600 }}>Registry</span>
          </div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, margin: 0 }}>Patient Directory & Management</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', fontSize: '0.925rem' }}>
            Search registered hospital patients, review registration history, update contact details, and dispatch allocations.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => navigate('/receptionist/patient-registration')}
          style={{ padding: '0.625rem 1.25rem', fontWeight: 600 }}
        >
          + Register New Patient
        </Button>
      </div>

      {/* Search Toolbar */}
      <Card>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '280px', position: 'relative' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search by Patient Code (e.g. PAT-00001), Name, Phone, or Email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}
              >
                ✕
              </button>
            )}
          </div>
          <Button type="submit" variant="primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <span>Search</span>
          </Button>
          {searchQuery && (
            <Button type="button" variant="outline" onClick={handleClearSearch}>
              Reset
            </Button>
          )}
        </form>
      </Card>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-error">
          <div>{error}</div>
        </div>
      )}

      {/* Patients Table Card */}
      <Card title={`Registered Patients (${patients.length})`}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <LoadingSpinner />
            <p style={{ marginTop: '0.75rem', color: 'var(--text-secondary)' }}>Searching hospital patient records...</p>
          </div>
        ) : patients.length === 0 ? (
          <div style={{
            padding: '3rem 1.5rem',
            textAlign: 'center',
            backgroundColor: 'var(--bg-page)',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border-color)'
          }}>
            <p style={{ fontWeight: 600, color: 'var(--text-secondary)', margin: 0 }}>
              {searchQuery ? `No registered patients match "${searchQuery}"` : 'No patients found in hospital database'}
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.35rem 0 1rem' }}>
              New walk-in or phone-registered patients can be enrolled immediately.
            </p>
            <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-registration')}>
              + Register New Patient
            </Button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Patient ID</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Full Name</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Age / Gender</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Contact Info</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Blood Group</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Emergency Contact</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((pt) => (
                  <tr key={pt.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '0.875rem 0.5rem' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '0.2rem 0.5rem',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: '#e0f2fe',
                        color: '#0369a1',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        fontFamily: 'monospace'
                      }}>
                        {pt.patientCode}
                      </span>
                    </td>
                    <td style={{ padding: '0.875rem 0.5rem' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{pt.fullName}</div>
                      {pt.knownAllergies && (
                        <div style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: '0.15rem' }}>
                          ⚠️ Allergy: {pt.knownAllergies}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.875rem 0.5rem', color: 'var(--text-secondary)' }}>
                      {pt.age != null ? `${pt.age} yrs` : 'N/A'} • {pt.gender}
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        DOB: {pt.dateOfBirth || 'N/A'}
                      </div>
                    </td>
                    <td style={{ padding: '0.875rem 0.5rem' }}>
                      <div style={{ fontWeight: 600 }}>{pt.phoneNumber}</div>
                      {pt.email && !pt.email.endsWith('@patient.medisphere.local') && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{pt.email}</div>
                      )}
                    </td>
                    <td style={{ padding: '0.875rem 0.5rem' }}>
                      {pt.bloodGroup ? (
                        <span style={{
                          display: 'inline-block',
                          padding: '0.15rem 0.45rem',
                          borderRadius: '9999px',
                          backgroundColor: '#fee2e2',
                          color: '#991b1b',
                          fontWeight: 700,
                          fontSize: '0.75rem'
                        }}>
                          {pt.bloodGroup}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>--</span>
                      )}
                    </td>
                    <td style={{ padding: '0.875rem 0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <div>{pt.emergencyContactName || '--'}</div>
                      <div style={{ color: 'var(--text-muted)' }}>{pt.emergencyContactPhone || ''}</div>
                    </td>
                    <td style={{ padding: '0.875rem 0.5rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem', flexWrap: 'nowrap' }}>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => navigate(`/receptionist/patient-allocation?patientId=${pt.id}&patientCode=${pt.patientCode}&patientName=${encodeURIComponent(pt.fullName)}`)}
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.78rem' }}
                        >
                          Allocate
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setViewingPatient(pt)}
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.78rem' }}
                        >
                          Details
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openHistoryModal(pt)}
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.78rem' }}
                        >
                          History
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(pt)}
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.78rem', color: '#0d9488' }}
                        >
                          Edit
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Edit Demographic Modal */}
      {editingPatient && (
        <div style={{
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
          zIndex: 1000,
          padding: '1.5rem'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-lg)',
            width: '100%',
            maxWidth: '680px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '2rem',
            boxShadow: 'var(--shadow-lg)',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                  Update Demographic Information
                </h2>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Patient Code: <strong>{editingPatient.patientCode}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            </div>

            <div style={{
              backgroundColor: '#f8fafc',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.625rem 0.875rem',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
              marginBottom: '1.25rem'
            }}>
              🔒 <strong>Clinical Privacy Notice:</strong> Receptionists are authorized to update contact details and basic demographics only. Prescriptions, clinical diagnoses, and physician notes are protected.
            </div>

            {editError && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                <div>{editError}</div>
              </div>
            )}

            {editSuccess && (
              <div className="alert alert-success" style={{ marginBottom: '1rem', backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>
                <div>{editSuccess}</div>
              </div>
            )}

            <form onSubmit={handleSaveEdit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-firstName">First Name *</label>
                  <input
                    id="edit-firstName"
                    name="firstName"
                    type="text"
                    className="form-input"
                    value={editFormData.firstName}
                    onChange={handleEditChange}
                    required
                    disabled={savingEdit}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-lastName">Last Name *</label>
                  <input
                    id="edit-lastName"
                    name="lastName"
                    type="text"
                    className="form-input"
                    value={editFormData.lastName}
                    onChange={handleEditChange}
                    required
                    disabled={savingEdit}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-phoneNumber">Phone Number *</label>
                  <input
                    id="edit-phoneNumber"
                    name="phoneNumber"
                    type="tel"
                    className="form-input"
                    value={editFormData.phoneNumber}
                    onChange={handleEditChange}
                    required
                    disabled={savingEdit}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-email">Email Address</label>
                  <input
                    id="edit-email"
                    name="email"
                    type="email"
                    className="form-input"
                    value={editFormData.email}
                    onChange={handleEditChange}
                    disabled={savingEdit}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-dateOfBirth">Date of Birth *</label>
                  <input
                    id="edit-dateOfBirth"
                    name="dateOfBirth"
                    type="date"
                    className="form-input"
                    value={editFormData.dateOfBirth}
                    onChange={handleEditChange}
                    required
                    disabled={savingEdit}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-gender">Gender *</label>
                  <select
                    id="edit-gender"
                    name="gender"
                    className="form-input"
                    value={editFormData.gender}
                    onChange={handleEditChange}
                    required
                    disabled={savingEdit}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-bloodGroup">Blood Group</label>
                  <select
                    id="edit-bloodGroup"
                    name="bloodGroup"
                    className="form-input"
                    value={editFormData.bloodGroup}
                    onChange={handleEditChange}
                    disabled={savingEdit}
                  >
                    <option value="">Select blood group</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label" htmlFor="edit-addressLine">Address</label>
                  <textarea
                    id="edit-addressLine"
                    name="addressLine"
                    className="form-input"
                    rows="2"
                    value={editFormData.addressLine}
                    onChange={handleEditChange}
                    disabled={savingEdit}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-emergencyContactName">Emergency Contact Name</label>
                  <input
                    id="edit-emergencyContactName"
                    name="emergencyContactName"
                    type="text"
                    className="form-input"
                    value={editFormData.emergencyContactName}
                    onChange={handleEditChange}
                    disabled={savingEdit}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-emergencyContactPhone">Emergency Contact Phone</label>
                  <input
                    id="edit-emergencyContactPhone"
                    name="emergencyContactPhone"
                    type="tel"
                    className="form-input"
                    value={editFormData.emergencyContactPhone}
                    onChange={handleEditChange}
                    disabled={savingEdit}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label" htmlFor="edit-knownAllergies">Known Allergies</label>
                  <input
                    id="edit-knownAllergies"
                    name="knownAllergies"
                    type="text"
                    className="form-input"
                    value={editFormData.knownAllergies}
                    onChange={handleEditChange}
                    disabled={savingEdit}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <Button type="button" variant="outline" onClick={closeEditModal} disabled={savingEdit}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={savingEdit}>
                  {savingEdit ? 'Saving Demographics...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Patient Details Modal */}
      {viewingPatient && (
        <div style={{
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
          zIndex: 1000,
          padding: '1.5rem',
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            width: '100%',
            maxWidth: '620px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '2rem',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            border: '1px solid #e2e8f0',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
              <div>
                <span style={{
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  color: '#0369a1',
                  backgroundColor: '#e0f2fe',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  display: 'inline-block',
                  marginBottom: '0.35rem',
                }}>
                  {viewingPatient.patientCode}
                </span>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                  {viewingPatient.fullName}
                </h2>
                <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Electronic Health Record Profile</span>
              </div>
              <button
                type="button"
                onClick={() => setViewingPatient(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: '#94a3b8' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Phone Number</span>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>
                  {viewingPatient.phoneNumber || '--'}
                </div>
              </div>

              <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Email Address</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a', marginTop: '0.2rem', wordBreak: 'break-all' }}>
                  {viewingPatient.email && !viewingPatient.email.endsWith('@patient.medisphere.local') ? viewingPatient.email : 'No personal email provided'}
                </div>
              </div>

              <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Demographics</span>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>
                  {viewingPatient.age != null ? `${viewingPatient.age} yrs • ` : ''}{viewingPatient.gender}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>DOB: {viewingPatient.dateOfBirth || 'N/A'}</div>
              </div>

              <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Blood Group</span>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: viewingPatient.bloodGroup ? '#dc2626' : '#94a3b8', marginTop: '0.2rem' }}>
                  {viewingPatient.bloodGroup || 'Unspecified'}
                </div>
              </div>

              <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', gridColumn: '1 / -1' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Residential Address</span>
                <div style={{ fontSize: '0.9rem', color: '#0f172a', marginTop: '0.2rem' }}>
                  {viewingPatient.addressLine || 'No address provided'}
                </div>
              </div>

              <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Emergency Contact Name</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a', marginTop: '0.2rem' }}>
                  {viewingPatient.emergencyContactName || '--'}
                </div>
              </div>

              <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Emergency Contact Phone</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a', marginTop: '0.2rem' }}>
                  {viewingPatient.emergencyContactPhone || '--'}
                </div>
              </div>

              {viewingPatient.knownAllergies && (
                <div style={{ padding: '0.85rem', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', gridColumn: '1 / -1' }}>
                  <span style={{ fontSize: '0.75rem', color: '#b91c1c', textTransform: 'uppercase', fontWeight: 700 }}>⚠️ Known Clinical Allergies</span>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#991b1b', marginTop: '0.2rem' }}>
                    {viewingPatient.knownAllergies}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.25rem' }}>
              <Button variant="outline" onClick={() => setViewingPatient(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const p = viewingPatient;
                  setViewingPatient(null);
                  navigate(`/receptionist/patient-allocation?patientId=${p.id}&patientCode=${p.patientCode}&patientName=${encodeURIComponent(p.fullName)}`);
                }}
              >
                Allocate Doctor
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Patient Appointment History Modal */}
      {historyPatient && (
        <div style={{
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
          zIndex: 1000,
          padding: '1.5rem',
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            width: '100%',
            maxWidth: '780px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '2rem',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            border: '1px solid #e2e8f0',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                  Consultation History — {historyPatient.fullName}
                </h2>
                <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                  Patient ID: <strong>{historyPatient.patientCode}</strong> • Phone: {historyPatient.phoneNumber}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setHistoryPatient(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: '#94a3b8' }}
              >
                ✕
              </button>
            </div>

            {loadingHistory ? (
              <div style={{ padding: '3rem', textAlign: 'center' }}>
                <LoadingSpinner />
                <p style={{ marginTop: '0.5rem', color: '#64748b', fontSize: '0.85rem' }}>
                  Retrieving appointment records...
                </p>
              </div>
            ) : patientAppointments.length === 0 ? (
              <div style={{ padding: '3rem 1.5rem', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px dashed #e2e8f0' }}>
                <p style={{ margin: 0, fontWeight: 600, color: '#475569' }}>No past appointments found for this patient.</p>
                <p style={{ margin: '0.25rem 0 1rem', fontSize: '0.8rem', color: '#94a3b8' }}>
                  You can allocate a new appointment slot right now.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const p = historyPatient;
                    setHistoryPatient(null);
                    navigate(`/receptionist/patient-allocation?patientId=${p.id}&patientCode=${p.patientCode}&patientName=${encodeURIComponent(p.fullName)}`);
                  }}
                >
                  Allocate Consultation Slot
                </Button>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="saas-table">
                  <thead>
                    <tr>
                      <th>Appt #</th>
                      <th>Date & Time</th>
                      <th>Consulting Doctor</th>
                      <th>Status</th>
                      <th>Reason / Complaint</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patientAppointments.map((appt) => (
                      <tr key={appt.id || appt.appointmentNumber}>
                        <td style={{ fontWeight: 700, fontFamily: 'monospace', color: '#0f172a' }}>
                          {appt.appointmentNumber}
                        </td>
                        <td style={{ fontSize: '0.825rem', whiteSpace: 'nowrap' }}>
                          <div>{new Date(appt.scheduledStartTime).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                          <div style={{ color: '#0d9488', fontWeight: 600 }}>{new Date(appt.scheduledStartTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{appt.doctorName}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{appt.doctorSpecialization}</div>
                        </td>
                        <td>
                          <span style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            backgroundColor: appt.status === 'COMPLETED' ? '#dcfce7' : appt.status === 'CANCELLED' ? '#fee2e2' : '#e0f2fe',
                            color: appt.status === 'COMPLETED' ? '#166534' : appt.status === 'CANCELLED' ? '#991b1b' : '#0369a1',
                          }}>
                            {appt.status}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: '#475569' }}>
                          {appt.reasonForVisit || 'General Consultation'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
              <Button variant="outline" onClick={() => setHistoryPatient(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientManagementPage;
