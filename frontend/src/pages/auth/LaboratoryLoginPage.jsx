import React from 'react';
import StaffWorkspaceLoginCard from '../../components/forms/StaffWorkspaceLoginCard';
import { ROUTES, USER_ROLES } from '../../utils/constants';

export const LaboratoryLoginPage = () => {
  return (
    <StaffWorkspaceLoginCard
      workspaceBadge="Laboratory Workspace"
      badgeClassName="badge-laboratory"
      title="Laboratory Staff Login"
      subtitle="Diagnostic Testing, Specimen Intake & Pathology Services"
      identifierId="lab-identifier"
      passwordId="lab-password"
      identifierPlaceholder="e.g. firstname.lastname.lab@medisphere.com or LAB-1001"
      identifierHint={
        <>
          Use your official MediSphere login ID (<code>firstname.lastname.lab@medisphere.com</code>) or Staff ID (<code>LAB-1001</code>).
        </>
      }
      submitLabel="Sign In to Diagnostic Workspace"
      verifyingLabel="Verifying Lab Credentials..."
      deactivatedMessage="Your laboratory account has been deactivated. Please contact hospital administration."
      missingProfileMessage="Unable to verify laboratory staff profile from server. Access denied."
      allowedRoles={[
        USER_ROLES.LABORATORY,
        USER_ROLES.LABORATORY_STAFF,
        'LAB_STAFF',
        'LABORATORY_STAFF',
        USER_ROLES.ADMIN,
      ]}
      roleDeniedMessage="Access denied. This workspace is reserved exclusively for Diagnostic Laboratory Staff. Please use your designated workspace."
      invalidCredentialsMessage="Invalid laboratory credentials or password."
      defaultRedirect={ROUTES.LAB_DASHBOARD}
      demoRoles={['LABORATORY_STAFF']}
      resolvingNoticeText="Resolving laboratory staff identifier..."
      activationToggleLabel="New Lab Staff? Activate Account from Email"
      activationHelpTitle="Newly Onboarded Laboratory Technician?"
      activationHelpText="Laboratory accounts are created by Hospital Administration. Please check your personal email for the single-use activation link to set your password before signing in."
      switcherLinks={[
        { to: ROUTES.PATIENT_LOGIN, label: 'Patient Login' },
        { to: ROUTES.DOCTOR_LOGIN, label: 'Doctor Login' },
        { to: ROUTES.RECEPTIONIST_LOGIN, label: 'Receptionist Login' },
      ]}
    />
  );
};

export default LaboratoryLoginPage;
