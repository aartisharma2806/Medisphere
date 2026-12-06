import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import patientService from '../../services/patientService';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ToastBanner from '../../components/common/ToastBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { RefreshIcon } from '../../components/common/Icons';

const extractInitials = (fullName) => {
  if (!fullName) return 'DR';
  const clean = fullName.replace(/^Dr\.\s*/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const PatientDoctorsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [doctors, setDoctors] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') || '');
  const [selectedSpecialization, setSelectedSpecialization] = useState(() => searchParams.get('specialization') || 'ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL');
  const requestSeqRef = useRef(0);

  const [selectedDoctorPreview, setSelectedDoctorPreview] = useState(null);
  const [doctorDetails, setDoctorDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchDoctors = useCallback(async () => {
    const reqId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const data = await patientService.getDoctors({
        specialization: selectedSpecialization,
        search: debouncedSearch,
        available: availabilityFilter === 'ALL' ? undefined : availabilityFilter,
      });
      if (reqId !== requestSeqRef.current) return;
      const list = Array.isArray(data) ? data : [];
      setDoctors(list);

      if (list.length > 0) {
        setSpecializations((prev) => {
          const merged = new Set(prev);
          list.forEach((d) => {
            if (d.specialization) merged.add(d.specialization);
          });
          return Array.from(merged).sort();
        });
      }
    } catch (err) {
      if (reqId !== requestSeqRef.current) return;
      setError(err.response?.data?.message || 'Unable to load hospital doctor directory.');
    } finally {
      if (reqId === requestSeqRef.current) setLoading(false);
    }
  }, [selectedSpecialization, debouncedSearch, availabilityFilter]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedSpecialization('ALL');
    setAvailabilityFilter('ALL');
  };

  const handleViewProfile = async (doctor) => {
    setSelectedDoctorPreview(doctor);
    setDoctorDetails(null);
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const data = await patientService.getDoctorDetails(doctor.id);
      setDoctorDetails(data);
    } catch (err) {
      setDetailsError(err.response?.data?.message || 'Unable to load full physician profile details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleBookWithDoctor = (doctorId) => {
    setSelectedDoctorPreview(null);
    navigate(`/patient/book-appointment?doctorId=${encodeURIComponent(doctorId)}`);
  };

  const detailInfo = doctorDetails || selectedDoctorPreview;
  const detailAvailable = Boolean(detailInfo?.isAvailable);

  return (
    <div>
      <PageHeader
        eyebrow="Care Team Directory"
        title="My Doctors & Specialists"
        subtitle="Explore attending physicians, review qualifications and clinic hours, and reserve consultation slots."
        actions={
          <Button variant="outline" size="sm" onClick={fetchDoctors}>
            <RefreshIcon size={15} />
            Refresh Directory
          </Button>
        }
      />

      <div className="filter-bar">
        <div className="filter-group" style={{ width: '100%' }}>
          <div style={{ flex: '1 1 220px' }}>
            <label htmlFor="doctor-search-input" className="form-label">Search Physician</label>
            <input
              id="doctor-search-input"
              type="search"
              className="form-input"
              placeholder="Name, specialization, qualification..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div style={{ flex: '1 1 180px' }}>
            <label htmlFor="doctor-spec-select" className="form-label">Specialization</label>
            <select
              id="doctor-spec-select"
              className="form-select"
              value={selectedSpecialization}
              onChange={(e) => setSelectedSpecialization(e.target.value)}
            >
              <option value="ALL">All Specializations</option>
              {specializations.map((spec) => (
                <option key={spec} value={spec}>{spec}</option>
              ))}
            </select>
          </div>
          <div style={{ flex: '1 1 170px' }}>
            <label htmlFor="doctor-avail-select" className="form-label">Availability</label>
            <select
              id="doctor-avail-select"
              className="form-select"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
            >
              <option value="ALL">All Physicians</option>
              <option value="AVAILABLE">Available Today</option>
              <option value="UNAVAILABLE">On Leave / Unavailable</option>
            </select>
          </div>
          {(searchQuery || selectedSpecialization !== 'ALL' || availabilityFilter !== 'ALL') && (
            <div style={{ alignSelf: 'end' }}>
              <Button variant="outline" size="sm" onClick={handleClearFilters}>
                Reset Filters
              </Button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading hospital physicians..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDoctors} />
      ) : doctors.length === 0 ? (
        <EmptyState
          title="No physicians found"
          description="No doctors matched your active search or specialization filters."
          action={
            <Button variant="outline" size="sm" onClick={handleClearFilters}>
              Clear All Filters
            </Button>
          }
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(275px, 1fr))', gap: '1.2rem' }}>
          {doctors.map((doc) => (
            <Card key={doc.id} interactive style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                    {doc.profilePictureUrl ? (
                      <img
                        src={doc.profilePictureUrl}
                        alt={doc.fullName}
                        style={{ width: '46px', height: '46px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '50%',
                          backgroundColor: 'var(--primary-50)',
                          color: 'var(--primary-700)',
                          border: '1px solid var(--primary-200)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {extractInitials(doc.fullName)}
                      </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ fontSize: '1.05rem', margin: 0 }}>{doc.fullName}</h3>
                      <div style={{ fontSize: '0.83rem', color: 'var(--primary-700)', fontWeight: 600 }}>
                        {doc.specialization || 'General Medicine'}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={doc.isAvailable ? 'AVAILABLE' : 'CANCELLED'} label={doc.isAvailable ? 'Available' : 'On Leave'} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.85rem' }}>
                  <div><strong>Qualification:</strong> {doc.qualification || 'Medical Specialist'}</div>
                  {doc.experience && <div><strong>Experience:</strong> {doc.experience}</div>}
                  <div>
                    <strong>Consultation Fee:</strong>{' '}
                    {doc.consultationFee !== null && doc.consultationFee !== undefined
                      ? formatCurrency(doc.consultationFee)
                      : 'Confirmed at desk'}
                  </div>
                  {doc.workingHours && <div><strong>Clinic Hours:</strong> {doc.workingHours}</div>}
                </div>

                {doc.biography && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '1rem' }}>
                    {doc.biography}
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                <Button variant="outline" size="sm" style={{ flex: 1 }} onClick={() => handleViewProfile(doc)}>
                  View Profile
                </Button>
                <Button
                  variant={doc.isAvailable ? 'primary' : 'secondary'}
                  size="sm"
                  style={{ flex: 1 }}
                  disabled={!doc.isAvailable}
                  onClick={() => handleBookWithDoctor(doc.id)}
                >
                  {doc.isAvailable ? 'Book Slot →' : 'Unavailable'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Doctor Details Modal */}
      <Modal
        isOpen={Boolean(selectedDoctorPreview)}
        onClose={() => setSelectedDoctorPreview(null)}
        title={detailInfo?.fullName || 'Doctor Profile'}
        subtitle={`${detailInfo?.specialization || 'General Medicine'} • ${detailAvailable ? 'Available for Booking' : 'On Leave'}`}
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setSelectedDoctorPreview(null)}>
              Close
            </Button>
            {detailInfo && (
              <Button
                variant={detailAvailable ? 'primary' : 'secondary'}
                size="sm"
                disabled={!detailAvailable}
                onClick={() => handleBookWithDoctor(detailInfo.id)}
              >
                {detailAvailable ? 'Book Appointment →' : 'Currently Unavailable'}
              </Button>
            )}
          </>
        }
      >
        {detailsLoading && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loading physician schedule & visit history...</p>}
        <ToastBanner type="warning" message={detailsError} onDismiss={() => setDetailsError(null)} />

        {detailInfo && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div className="ms-form-grid-2" style={{ backgroundColor: 'var(--bg-page)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div>
                <div className="form-label">Qualifications</div>
                <div style={{ fontWeight: 600 }}>{detailInfo.qualification || 'Not specified'}</div>
              </div>
              <div>
                <div className="form-label">Consultation Fee</div>
                <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>
                  {detailInfo.consultationFee !== null && detailInfo.consultationFee !== undefined
                    ? formatCurrency(detailInfo.consultationFee)
                    : 'Not specified'}
                </div>
              </div>
              <div>
                <div className="form-label">Clinic Working Hours</div>
                <div style={{ fontWeight: 600, color: 'var(--primary-700)' }}>{detailInfo.workingHours || 'Not specified'}</div>
              </div>
              {doctorDetails?.lunchBreak && (
                <div>
                  <div className="form-label">Break & Slot Duration</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    {doctorDetails.lunchBreak} ({doctorDetails.slotDurationMinutes || 30} min slots)
                  </div>
                </div>
              )}
            </div>

            {detailInfo.biography && (
              <div>
                <div className="form-label" style={{ marginBottom: '0.3rem' }}>Clinical Biography</div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, margin: 0 }}>
                  {detailInfo.biography}
                </p>
              </div>
            )}

            {doctorDetails && (
              <div>
                <div className="form-label" style={{ marginBottom: '0.45rem' }}>
                  Remaining Slots Today ({doctorDetails.todayAvailableSlots?.length || 0})
                </div>
                {!detailAvailable ? (
                  <p style={{ fontSize: '0.86rem', color: 'var(--danger)' }}>
                    Doctor is currently off duty. Upcoming dates can be chosen during booking.
                  </p>
                ) : doctorDetails.todayAvailableSlots?.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    {doctorDetails.todayAvailableSlots.slice(0, 8).map((slot) => (
                      <span key={slot} className="status-pill status-pill-teal">
                        {slot}
                      </span>
                    ))}
                    {doctorDetails.todayAvailableSlots.length > 8 && (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
                        +{doctorDetails.todayAvailableSlots.length - 8} more
                      </span>
                    )}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    No remaining slots today. Future dates can be selected during booking.
                  </p>
                )}
              </div>
            )}

            {doctorDetails && (
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                  <span className="form-label">Your Consultation History With This Physician</span>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-700)' }}>
                    {doctorDetails.totalPatientVisitsWithDoctor || 0} visit(s)
                  </span>
                </div>
                {doctorDetails.patientAppointmentsWithDoctor?.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {doctorDetails.patientAppointmentsWithDoctor.slice(0, 4).map((visit) => (
                      <div
                        key={visit.appointmentId}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '0.5rem',
                          padding: '0.6rem 0.85rem',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-page)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                            #{visit.appointmentNumber} • {formatDateTime(visit.scheduledStartTime)}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {visit.reasonForVisit || 'Outpatient Consultation'}
                          </div>
                        </div>
                        <StatusBadge status={visit.status} showDot={false} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                    No prior consultations recorded between you and {detailInfo.fullName}.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PatientDoctorsPage;
