import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import patientService from '../../services/patientService';

const getApiErrorMessage = (err, fallback) => {
  if (!err?.response) {
    return 'Network error: Unable to contact MediSphere healthcare directory. Please retry.';
  }
  if (err.response.status === 401) {
    return 'Your authentication session has expired. Please sign in again.';
  }
  return err.response?.data?.message || fallback;
};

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

  // Filters
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') || '');
  const [selectedSpecialization, setSelectedSpecialization] = useState(() => searchParams.get('specialization') || 'ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL'); // 'ALL', 'AVAILABLE', 'UNAVAILABLE'
  const requestSeqRef = useRef(0);

  // Doctor Details Modal state
  const [selectedDoctorPreview, setSelectedDoctorPreview] = useState(null);
  const [doctorDetails, setDoctorDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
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

      // Preserve union of discovered specializations across filtered views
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
      console.error('Failed to load doctors directory:', err);
      setError(getApiErrorMessage(err, 'Unable to load hospital doctor directory.'));
    } finally {
      if (reqId === requestSeqRef.current) {
        setLoading(false);
      }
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
      console.error('Failed to load doctor profile:', err);
      setDetailsError(getApiErrorMessage(err, 'Unable to load full physician profile details.'));
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleBookWithDoctor = (doctorId) => {
    setSelectedDoctorPreview(null);
    navigate(`/patient/book-appointment?doctorId=${encodeURIComponent(doctorId)}`);
  };

  const formatFee = (fee) => {
    if (fee === null || fee === undefined || fee === '' || Number.isNaN(Number(fee))) {
      return 'Not specified';
    }
    return `$${Number(fee).toFixed(2)}`;
  };

  const formatDateTime = (isoString) => {
    if (!isoString) return '—';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#0d9488',
              backgroundColor: 'rgba(13, 148, 136, 0.1)',
              padding: '0.2rem 0.55rem',
              borderRadius: '4px',
              marginBottom: '0.35rem',
            }}
          >
            Care Team Directory
          </span>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            My Doctors & Specialists
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Explore attending physicians, review qualifications and clinic hours, and schedule a visit.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchDoctors}
          style={{
            padding: '0.55rem 1rem',
            backgroundColor: '#ffffff',
            color: '#334155',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          ↻ Refresh Directory
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1.15rem 1.25rem',
          marginBottom: '1.5rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '1rem',
          alignItems: 'end',
          boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
        }}
      >
        <div>
          <label htmlFor="doctor-search-input" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
            Search Physician
          </label>
          <input
            id="doctor-search-input"
            type="text"
            placeholder="Name, specialty, qualification..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div>
          <label htmlFor="specialization-select" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
            Specialization
          </label>
          <select
            id="specialization-select"
            value={selectedSpecialization}
            onChange={(e) => setSelectedSpecialization(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 0.75rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: '0.85rem',
              color: '#0f172a',
            }}
          >
            <option value="ALL">All Specializations</option>
            {specializations.map((spec) => (
              <option key={spec} value={spec}>
                {spec}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="availability-select" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
            Availability
          </label>
          <select
            id="availability-select"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 0.75rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              fontSize: '0.85rem',
              color: '#0f172a',
            }}
          >
            <option value="ALL">All Availability</option>
            <option value="AVAILABLE">Available Today</option>
            <option value="UNAVAILABLE">Unavailable / On Leave</option>
          </select>
        </div>

        {(searchQuery || selectedSpecialization !== 'ALL' || availabilityFilter !== 'ALL') && (
          <div>
            <button
              type="button"
              onClick={handleClearFilters}
              style={{
                width: '100%',
                height: '38px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#334155',
                fontSize: '0.825rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Doctors Grid */}
      {loading ? (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '3rem 1rem', textAlign: 'center', color: '#64748b' }}>
          Loading hospital physicians...
        </div>
      ) : error ? (
        <div style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '12px', padding: '1.75rem', textAlign: 'center', color: '#be123c' }}>
          <p style={{ margin: '0 0 0.85rem', fontWeight: 600 }}>{error}</p>
          <button
            type="button"
            onClick={fetchDoctors}
            style={{ padding: '0.5rem 1.15rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
          >
            Retry
          </button>
        </div>
      ) : doctors.length === 0 ? (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '3rem 1.5rem', textAlign: 'center', color: '#64748b' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.35rem' }}>
            No matching physicians found
          </h3>
          <p style={{ margin: '0 0 1.25rem', fontSize: '0.875rem' }}>
            Try adjusting your search query, specialization, or availability filter.
          </p>
          {(searchQuery || selectedSpecialization !== 'ALL' || availabilityFilter !== 'ALL') && (
            <button
              type="button"
              onClick={handleClearFilters}
              style={{ padding: '0.55rem 1.15rem', backgroundColor: '#0d9488', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
            >
              Show All Doctors
            </button>
          )}
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {doctors.map((doc) => {
            const available = Boolean(doc.isAvailable);
            return (
              <div
                key={doc.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  padding: '1.35rem',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                      {doc.avatarUrl ? (
                        <img
                          src={doc.avatarUrl}
                          alt={doc.fullName}
                          style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '1px solid #cbd5e1', flexShrink: 0 }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(13, 148, 136, 0.12)',
                            color: '#0d9488',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '0.95rem',
                            flexShrink: 0,
                          }}
                        >
                          {extractInitials(doc.fullName)}
                        </div>
                      )}
                      <div>
                        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                          {doc.fullName}
                        </h2>
                        <div style={{ fontSize: '0.82rem', color: '#0d9488', fontWeight: 600, marginTop: '0.15rem' }}>
                          {doc.specialization || 'General Medicine'}
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '0.2rem 0.55rem',
                        borderRadius: '4px',
                        backgroundColor: available ? '#dcfce7' : '#fee2e2',
                        color: available ? '#166534' : '#991b1b',
                        flexShrink: 0,
                      }}
                    >
                      {available ? 'Available' : 'On Leave'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.825rem', color: '#475569', marginBottom: '1rem' }}>
                    <div>
                      <strong style={{ color: '#334155' }}>Qualification:</strong> {doc.qualification || 'Not specified'}
                    </div>
                    {doc.experience && (
                      <div>
                        <strong style={{ color: '#334155' }}>Experience:</strong> {doc.experience}
                      </div>
                    )}
                    <div>
                      <strong style={{ color: '#334155' }}>Consultation Fee:</strong> {formatFee(doc.consultationFee)}
                    </div>
                    <div>
                      <strong style={{ color: '#334155' }}>Working Hours:</strong> {doc.workingHours || 'Not specified'}
                    </div>
                  </div>

                  {doc.biography && (
                    <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.5, margin: '0 0 1rem' }}>
                      {doc.biography}
                    </p>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.65rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.9rem' }}>
                  <button
                    type="button"
                    onClick={() => handleViewProfile(doc)}
                    style={{
                      flex: 1,
                      padding: '0.55rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#f8fafc',
                      color: '#0f172a',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    disabled={!available}
                    onClick={() => handleBookWithDoctor(doc.id)}
                    style={{
                      flex: 1,
                      padding: '0.55rem 0.75rem',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: available ? '#0d9488' : '#e2e8f0',
                      color: available ? '#ffffff' : '#94a3b8',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: available ? 'pointer' : 'not-allowed',
                    }}
                  >
                    Book Appointment
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Doctor Profile Details Modal */}
      {selectedDoctorPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doctor-profile-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '640px',
              padding: '1.75rem',
              boxShadow: '0 20px 30px rgba(0,0,0,0.18)',
              border: '1px solid #e2e8f0',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            {(() => {
              const info = doctorDetails || selectedDoctorPreview;
              const isAvail = Boolean(info?.isAvailable);
              return (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                      {info?.avatarUrl ? (
                        <img
                          src={info.avatarUrl}
                          alt={info.fullName}
                          style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', border: '1px solid #cbd5e1' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '56px',
                            height: '56px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(13, 148, 136, 0.14)',
                            color: '#0d9488',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '1.15rem',
                          }}
                        >
                          {extractInitials(info?.fullName)}
                        </div>
                      )}
                      <div>
                        <h2 id="doctor-profile-modal-title" style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                          {info?.fullName}
                        </h2>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.85rem', color: '#0d9488', fontWeight: 700 }}>
                            {info?.specialization || 'General Medicine'}
                          </span>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              padding: '0.15rem 0.5rem',
                              borderRadius: '4px',
                              backgroundColor: isAvail ? '#dcfce7' : '#fee2e2',
                              color: isAvail ? '#166534' : '#991b1b',
                            }}
                          >
                            {isAvail ? 'Available' : 'On Leave'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label="Close doctor profile modal"
                      onClick={() => setSelectedDoctorPreview(null)}
                      style={{ background: 'none', border: 'none', fontSize: '1.35rem', color: '#64748b', cursor: 'pointer' }}
                    >
                      ×
                    </button>
                  </div>

                  {detailsLoading && (
                    <div style={{ fontSize: '0.825rem', color: '#64748b', marginBottom: '0.85rem' }}>
                      Loading verified doctor schedule and your visit history...
                    </div>
                  )}

                  {detailsError && (
                    <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '8px', color: '#be123c', fontSize: '0.825rem', marginBottom: '1rem' }}>
                      {detailsError}
                    </div>
                  )}

                  {/* Approved Public Doctor Information */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                      gap: '0.9rem',
                      backgroundColor: '#f8fafc',
                      padding: '1rem',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      marginBottom: '1.25rem',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Qualifications</div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a', marginTop: '0.15rem' }}>
                        {info?.qualification || 'Not specified'}
                      </div>
                    </div>
                    {info?.experience && (
                      <div>
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Experience</div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a', marginTop: '0.15rem' }}>
                          {info.experience}
                        </div>
                      </div>
                    )}
                    <div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Consultation Fee</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                        {formatFee(info?.consultationFee)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Clinic Working Hours</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0d9488', marginTop: '0.15rem' }}>
                        {info?.workingHours || 'Not specified'}
                      </div>
                      {doctorDetails?.lunchBreak && (
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          Lunch break: {doctorDetails.lunchBreak}
                          {doctorDetails.slotDurationMinutes ? ` • ${doctorDetails.slotDurationMinutes} min slots` : ''}
                        </div>
                      )}
                    </div>
                  </div>

                  {info?.biography && (
                    <div style={{ marginBottom: '1.25rem' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                        Clinical Biography
                      </div>
                      <p style={{ fontSize: '0.875rem', color: '#475569', lineHeight: 1.55, margin: 0 }}>
                        {info.biography}
                      </p>
                    </div>
                  )}

                  {/* Today's Available Consultation Slots Preview */}
                  {doctorDetails && (
                    <div style={{ marginBottom: '1.25rem' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: '0.45rem' }}>
                        Remaining Slots Today ({doctorDetails.todayAvailableSlots?.length || 0})
                      </div>
                      {!isAvail ? (
                        <div style={{ fontSize: '0.825rem', color: '#dc2626' }}>
                          Doctor is currently off-duty. Please check upcoming dates during booking.
                        </div>
                      ) : doctorDetails.todayAvailableSlots?.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                          {doctorDetails.todayAvailableSlots.slice(0, 8).map((slot) => (
                            <span
                              key={slot}
                              style={{
                                fontSize: '0.76rem',
                                fontWeight: 600,
                                padding: '0.25rem 0.6rem',
                                borderRadius: '6px',
                                backgroundColor: '#f0fdfa',
                                border: '1px solid #ccfbf1',
                                color: '#0f766e',
                              }}
                            >
                              {slot}
                            </span>
                          ))}
                          {doctorDetails.todayAvailableSlots.length > 8 && (
                            <span style={{ fontSize: '0.76rem', color: '#64748b', alignSelf: 'center' }}>
                              +{doctorDetails.todayAvailableSlots.length - 8} more
                            </span>
                          )}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.825rem', color: '#64748b' }}>
                          No remaining consultation slots for today. Future dates can be selected during booking.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Patient's Own Visit Relationship (Strictly Scoped) */}
                  {doctorDetails && (
                    <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem', marginBottom: '1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase' }}>
                          Your Consultation History With This Physician
                        </span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0d9488' }}>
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
                                padding: '0.6rem 0.8rem',
                                borderRadius: '8px',
                                backgroundColor: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                fontSize: '0.8rem',
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 700, color: '#0f172a' }}>
                                  #{visit.appointmentNumber} • {formatDateTime(visit.scheduledStartTime)}
                                </div>
                                <div style={{ color: '#64748b', fontSize: '0.76rem' }}>
                                  {visit.reasonForVisit || 'Outpatient Consultation'}
                                </div>
                              </div>
                              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0d9488' }}>
                                {visit.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.825rem', color: '#64748b' }}>
                          No prior visits recorded between you and {info?.fullName}.
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedDoctorPreview(null)}
                      style={{
                        padding: '0.55rem 1.15rem',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#f8fafc',
                        color: '#334155',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      disabled={!isAvail}
                      onClick={() => handleBookWithDoctor(info.id)}
                      style={{
                        padding: '0.55rem 1.35rem',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: isAvail ? '#0d9488' : '#cbd5e1',
                        color: '#ffffff',
                        fontWeight: 600,
                        cursor: isAvail ? 'pointer' : 'not-allowed',
                      }}
                    >
                      {isAvail ? 'Book Appointment →' : 'Currently Unavailable'}
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientDoctorsPage;
