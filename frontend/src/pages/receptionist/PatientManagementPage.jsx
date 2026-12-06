import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import receptionistService from '../../services/receptionistService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ToastBanner from '../../components/common/ToastBanner';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { UsersIcon, PlusIcon, SearchIcon } from '../../components/common/Icons';
import { formatDate, formatTime } from '../../utils/formatters';

const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const PatientManagementPage = () => {
  const navigate = useNavigate();

  const [patients, setPatients] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
  const [editToast, setEditToast] = useState(null);

  const [viewingPatient, setViewingPatient] = useState(null);
  const [historyPatient, setHistoryPatient] = useState(null);
  const [patientAppointments, setPatientAppointments] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchPatients = useCallback(async (query = '') => {
    setLoading(true);
    setError('');
    try {
      const data = await receptionistService.searchPatients(query);
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load patient directory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPatients('');
  }, [fetchPatients]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchPatients(searchQuery.trim());
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    fetchPatients('');
  };

  const openEditModal = (patient) => {
    setEditingPatient(patient);
    setEditToast(null);
    setEditFormData({
      firstName: patient.firstName || '',
      lastName: patient.lastName || '',
      dateOfBirth: patient.dateOfBirth || '',
      gender: patient.gender || 'Male',
      phoneNumber: patient.phoneNumber || '',
      email:
        patient.email && !patient.email.endsWith('@patient.medisphere.local')
          ? patient.email
          : '',
      bloodGroup: patient.bloodGroup || '',
      addressLine: patient.addressLine || '',
      emergencyContactName: patient.emergencyContactName || '',
      emergencyContactPhone: patient.emergencyContactPhone || '',
      knownAllergies: patient.knownAllergies || '',
    });
  };

  const openHistoryModal = async (patient) => {
    setHistoryPatient(patient);
    setLoadingHistory(true);
    setPatientAppointments([]);
    try {
      const data = await receptionistService.getAppointments({
        search: patient.patientCode,
      });
      setPatientAppointments(Array.isArray(data) ? data : []);
    } catch {
      setPatientAppointments([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingPatient) return;
    setSavingEdit(true);
    setEditToast(null);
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

      setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setEditToast({
        type: 'success',
        title: 'Demographics Saved',
        message: 'Patient contact and intake details updated successfully.',
      });
      setTimeout(() => setEditingPatient(null), 900);
    } catch (err) {
      setEditToast({
        type: 'error',
        title: 'Update Failed',
        message: err.response?.data?.message || err.message || 'Unable to save demographic changes.',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Patient Directory & Management"
        subtitle="Search registered hospital patients, inspect visit history, update demographics, and allocate appointments."
        actions={
          <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-registration')}>
            <PlusIcon size={15} />
            Register New Patient
          </Button>
        }
      />

      {/* Search Bar */}
      <Card style={{ marginBottom: '1.25rem' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1 1 260px', position: 'relative' }}>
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
              aria-label="Search patient registry"
              placeholder="Search by Patient ID (PT-...), full name, phone, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>
          <Button type="submit" variant="primary" size="sm">
            Search
          </Button>
          {searchQuery && (
            <Button type="button" variant="outline" size="sm" onClick={handleClearSearch}>
              Clear
            </Button>
          )}
        </form>
      </Card>

      {/* Patient Directory Table */}
      <Card noPadding>
        {loading ? (
          <div style={{ padding: '1.25rem' }}>
            <TableSkeleton rows={6} cols={6} />
          </div>
        ) : error ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={error} onRetry={() => fetchPatients(searchQuery)} />
          </div>
        ) : patients.length === 0 ? (
          <EmptyState
            icon={<UsersIcon size={26} />}
            title="No patients found"
            description={
              searchQuery
                ? `No registered patients match "${searchQuery}".`
                : 'New patients registered through the intake desk will appear here.'
            }
            action={
              <Button variant="primary" size="sm" onClick={() => navigate('/receptionist/patient-registration')}>
                Register New Patient
              </Button>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Patient Name</th>
                  <th>Age & Gender</th>
                  <th>Contact Info</th>
                  <th>Blood Group</th>
                  <th>Emergency Contact</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((pt) => (
                  <tr key={pt.id}>
                    <td>
                      <code
                        style={{
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          color: '#1D4ED8',
                          backgroundColor: '#EFF6FF',
                          padding: '0.2rem 0.5rem',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        {pt.patientCode}
                      </code>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{pt.fullName}</div>
                      {pt.knownAllergies && (
                        <div style={{ fontSize: '0.74rem', color: '#B91C1C', fontWeight: 600, marginTop: '0.15rem' }}>
                          Allergy: {pt.knownAllergies}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>
                        {pt.age != null ? `${pt.age} yrs` : 'N/A'} • {pt.gender}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        DOB: {formatDate(pt.dateOfBirth)}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{pt.phoneNumber}</div>
                      {pt.email && !pt.email.endsWith('@patient.medisphere.local') && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{pt.email}</div>
                      )}
                    </td>
                    <td>
                      {pt.bloodGroup ? (
                        <span className="badge badge-danger">{pt.bloodGroup}</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>{pt.emergencyContactName || '—'}</div>
                      {pt.emergencyContactPhone && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{pt.emergencyContactPhone}</div>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            navigate(
                              `/receptionist/patient-allocation?patientId=${pt.id}&patientCode=${pt.patientCode}&patientName=${encodeURIComponent(pt.fullName)}`
                            )
                          }
                        >
                          Allocate
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => setViewingPatient(pt)}>
                          Details
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(pt)}>
                          Edit
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => openHistoryModal(pt)}>
                          History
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

      {/* View Demographics Modal */}
      <Modal
        isOpen={Boolean(viewingPatient)}
        onClose={() => setViewingPatient(null)}
        title={viewingPatient?.fullName || 'Patient Profile'}
        subtitle={viewingPatient ? `Patient ID: ${viewingPatient.patientCode}` : ''}
        size="md"
        footer={
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', width: '100%' }}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const target = viewingPatient;
                setViewingPatient(null);
                openEditModal(target);
              }}
            >
              Edit Demographics
            </Button>
            <Button variant="primary" size="sm" onClick={() => setViewingPatient(null)}>
              Close
            </Button>
          </div>
        }
      >
        {viewingPatient && (
          <div className="ms-form-grid-2" style={{ gap: '0.85rem', fontSize: '0.88rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Date of Birth / Age</div>
              <div style={{ fontWeight: 600, marginTop: '0.15rem' }}>
                {formatDate(viewingPatient.dateOfBirth)} ({viewingPatient.age ?? 'N/A'} yrs)
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Gender & Blood Group</div>
              <div style={{ fontWeight: 600, marginTop: '0.15rem' }}>
                {viewingPatient.gender} • {viewingPatient.bloodGroup || 'Unrecorded'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Phone Number</div>
              <div style={{ fontWeight: 600, marginTop: '0.15rem' }}>{viewingPatient.phoneNumber}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Email Address</div>
              <div style={{ fontWeight: 600, marginTop: '0.15rem', wordBreak: 'break-all' }}>
                {viewingPatient.email && !viewingPatient.email.endsWith('@patient.medisphere.local')
                  ? viewingPatient.email
                  : 'Walk-in (no portal email)'}
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Address</div>
              <div style={{ fontWeight: 500, marginTop: '0.15rem' }}>{viewingPatient.addressLine || 'Not provided'}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Emergency Contact</div>
              <div style={{ fontWeight: 600, marginTop: '0.15rem' }}>
                {viewingPatient.emergencyContactName || 'None'}
                {viewingPatient.emergencyContactPhone ? ` (${viewingPatient.emergencyContactPhone})` : ''}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Known Allergies</div>
              <div style={{ fontWeight: 600, color: viewingPatient.knownAllergies ? '#B91C1C' : 'var(--text-main)', marginTop: '0.15rem' }}>
                {viewingPatient.knownAllergies || 'None recorded'}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Demographics Modal */}
      <Modal
        isOpen={Boolean(editingPatient)}
        onClose={() => !savingEdit && setEditingPatient(null)}
        title={`Edit Demographics: ${editingPatient?.fullName || ''}`}
        subtitle={editingPatient?.patientCode || ''}
        size="lg"
      >
        <form onSubmit={handleSaveEdit}>
          {editToast && (
            <div style={{ marginBottom: '1rem' }}>
              <ToastBanner
                type={editToast.type}
                title={editToast.title}
                message={editToast.message}
                onClose={() => setEditToast(null)}
              />
            </div>
          )}
          <fieldset disabled={savingEdit} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="ms-form-grid-2" style={{ marginBottom: '0.85rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editFormData.firstName}
                  onChange={(e) => setEditFormData({ ...editFormData, firstName: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editFormData.lastName}
                  onChange={(e) => setEditFormData({ ...editFormData, lastName: e.target.value })}
                />
              </div>
            </div>

            <div className="ms-form-grid-3" style={{ marginBottom: '0.85rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={editFormData.dateOfBirth}
                  onChange={(e) => setEditFormData({ ...editFormData, dateOfBirth: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Gender</label>
                <select
                  className="form-select"
                  value={editFormData.gender}
                  onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Blood Group</label>
                <select
                  className="form-select"
                  value={editFormData.bloodGroup}
                  onChange={(e) => setEditFormData({ ...editFormData, bloodGroup: e.target.value })}
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg || 'unset'} value={bg}>{bg || 'Not Specified'}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="ms-form-grid-2" style={{ marginBottom: '0.85rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  className="form-input"
                  required
                  value={editFormData.phoneNumber}
                  onChange={(e) => setEditFormData({ ...editFormData, phoneNumber: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                />
              </div>
            </div>

            <div className="ms-form-grid-2" style={{ marginBottom: '0.85rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Emergency Contact Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.emergencyContactName}
                  onChange={(e) => setEditFormData({ ...editFormData, emergencyContactName: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Emergency Contact Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={editFormData.emergencyContactPhone}
                  onChange={(e) => setEditFormData({ ...editFormData, emergencyContactPhone: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Residential Address</label>
              <input
                type="text"
                className="form-input"
                value={editFormData.addressLine}
                onChange={(e) => setEditFormData({ ...editFormData, addressLine: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Known Allergies</label>
              <textarea
                rows="2"
                className="form-textarea"
                value={editFormData.knownAllergies}
                onChange={(e) => setEditFormData({ ...editFormData, knownAllergies: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.625rem', marginTop: '1rem' }}>
              <Button type="button" variant="outline" onClick={() => setEditingPatient(null)} disabled={savingEdit}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={savingEdit}>
                Save Demographics
              </Button>
            </div>
          </fieldset>
        </form>
      </Modal>

      {/* Appointment History Modal */}
      <Modal
        isOpen={Boolean(historyPatient)}
        onClose={() => setHistoryPatient(null)}
        title={`Visit History: ${historyPatient?.fullName || ''}`}
        subtitle={historyPatient ? `Patient Code: ${historyPatient.patientCode}` : ''}
        size="lg"
        footer={
          <Button variant="primary" size="sm" onClick={() => setHistoryPatient(null)}>
            Close
          </Button>
        }
      >
        {loadingHistory ? (
          <TableSkeleton rows={3} cols={4} />
        ) : patientAppointments.length === 0 ? (
          <EmptyState
            title="No previous appointments"
            description="No scheduled or completed consultations were found for this patient."
          />
        ) : (
          <div className="table-responsive">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Appt #</th>
                  <th>Date & Time</th>
                  <th>Doctor</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {patientAppointments.map((a) => (
                  <tr key={a.id}>
                    <td><code>{a.appointmentNumber}</code></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {formatDate(a.scheduledStartTime)} {formatTime(a.scheduledStartTime)}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{a.doctorName}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{a.doctorSpecialization}</div>
                    </td>
                    <td>{a.reasonForVisit || 'General Visit'}</td>
                    <td><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PatientManagementPage;
