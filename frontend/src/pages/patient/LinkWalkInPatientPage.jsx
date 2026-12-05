import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';
import { useAuth } from '../../hooks/useAuth';
import LinkWalkInRecordForm from '../../components/patient/LinkWalkInRecordForm';

export const LinkWalkInPatientPage = () => {
  const { user, profile } = useAuth();
  const accountEmail = user?.email || profile?.email || '';

  return (
    <div style={{ maxWidth: '680px', margin: '2rem auto', padding: '0 1rem' }}>
      <div className="card" style={{ padding: '2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
            Link Existing Walk-In Patient Record
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.45rem', lineHeight: 1.5 }}>
            Connect your front-desk registration{accountEmail ? ` to verified account ${accountEmail}` : ''} so all
            prior visits and reports appear automatically.
          </p>
        </div>

        <LinkWalkInRecordForm />

        <div
          style={{
            marginTop: '1.5rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            fontSize: '0.85rem',
          }}
        >
          <Link to="/patient/profile" style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>
            &larr; Back to My Profile
          </Link>
          <Link
            to={ROUTES.PATIENT_COMPLETE_PROFILE}
            style={{ color: 'var(--text-secondary)', fontWeight: 600, textDecoration: 'none' }}
          >
            New Patient? Complete New Profile
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LinkWalkInPatientPage;

