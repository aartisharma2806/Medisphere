import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';
import { useAuth } from '../../hooks/useAuth';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import LinkWalkInRecordForm from '../../components/patient/LinkWalkInRecordForm';

export const LinkWalkInPatientPage = () => {
  const { user, profile } = useAuth();
  const accountEmail = user?.email || profile?.email || '';

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto' }}>
      <PageHeader
        eyebrow="Record Linking"
        title="Link Existing Walk-In Patient Record"
        subtitle={`Connect your front-desk hospital registration${accountEmail ? ` to ${accountEmail}` : ''} so prior visits appear under your portal.`}
      />

      <Card>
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
            fontSize: '0.875rem',
          }}
        >
          <Link to="/patient/profile" style={{ color: 'var(--primary-700)', fontWeight: 600 }}>
            &larr; Back to My Profile
          </Link>
          <Link to={ROUTES.PATIENT_COMPLETE_PROFILE} style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
            Complete New Profile Details →
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default LinkWalkInPatientPage;
