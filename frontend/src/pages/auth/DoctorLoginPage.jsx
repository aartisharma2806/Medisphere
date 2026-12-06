import React from 'react';
import StaffWorkspaceLoginCard from '../../components/forms/StaffWorkspaceLoginCard';
import { ROUTES, USER_ROLES } from '../../utils/constants';

export const DoctorLoginPage = () => {
  return (
    <StaffWorkspaceLoginCard
      workspaceBadge="Doctor Workspace"
      badgeClassName="badge-doctor"
      title="Doctor Login"
      subtitle="Physician & Clinical Specialist Workspace"
      identifierId="doctor-identifier"
      passwordId="doctor-password"
      identifierPlaceholder="e.g. firstname.lastname.doctor@medisphere.com or DOC-1001"
      identifierHint={
        <>
          Use your official MediSphere login ID (<code>firstname.lastname.doctor@medisphere.com</code>) or Staff ID (<code>DOC-1001</code>).
        </>
      }
      submitLabel="Sign In to Doctor Workspace"
      verifyingLabel="Verifying Doctor Credentials..."
      deactivatedMessage="Your doctor account has been deactivated. Please contact hospital administration."
      missingProfileMessage="Unable to verify doctor account profile from server. Access denied."
      allowedRoles={[USER_ROLES.DOCTOR, USER_ROLES.ADMIN]}
      roleDeniedMessage="Access denied. This login is reserved exclusively for Doctors. Please use your designated workspace."
      invalidCredentialsMessage="Invalid doctor credentials or password. Please verify your Staff ID / email."
      defaultRedirect={ROUTES.DOCTOR_DASHBOARD}
      demoRoles={['DOCTOR']}
      resolvingNoticeText="Resolving doctor staff identifier..."
      formatResolvingName={(identity) => `Authenticating as Dr. ${identity.fullName || identity.staffId}...`}
      activationToggleLabel="New Doctor? Activate Account from Email"
      activationHelpTitle="Newly Onboarded Doctor?"
      activationHelpText="Doctor accounts are created by Hospital Administration. Please check your personal email for the single-use activation link to set your password before signing in."
      switcherLinks={[
        { to: ROUTES.PATIENT_LOGIN, label: 'Patient Login' },
        { to: ROUTES.RECEPTIONIST_LOGIN, label: 'Receptionist Login' },
        { to: ROUTES.LAB_LOGIN, label: 'Laboratory Login' },
      ]}
    />
  );
};

export default DoctorLoginPage;
