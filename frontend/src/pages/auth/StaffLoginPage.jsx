import React from 'react';
import StaffWorkspaceLoginCard from '../../components/forms/StaffWorkspaceLoginCard';
import { ROUTES } from '../../utils/constants';

export const StaffLoginPage = () => {
  return (
    <StaffWorkspaceLoginCard
      workspaceBadge="Authorized Personnel Only"
      badgeClassName="badge-receptionist"
      title="Hospital Staff Portal"
      subtitle="Clinical, reception, and diagnostic laboratory workspaces"
      showOnboardingBanner
      identifierId="staff-identifier"
      passwordId="staff-password"
      identifierPlaceholder="e.g. firstname.lastname.role@medisphere.com or Staff ID"
      identifierHint={
        <>
          Enter your official MediSphere login ID (<code>firstname.lastname.role@medisphere.com</code>) or Staff ID.
        </>
      }
      submitLabel="Sign In to Staff Workspace"
      verifyingLabel="Verifying Staff Credentials..."
      deactivatedMessage="This staff account has been deactivated. Please contact hospital administration."
      missingProfileMessage="Unable to verify staff account profile from server. Access denied."
      rejectPatientOnly
      roleDeniedMessage="Access denied. This portal is strictly for hospital staff. Please use the Patient Portal."
      invalidCredentialsMessage="Invalid credentials. Please verify your Staff Login ID and password."
      useRoleBasedRedirect
      defaultRedirect={ROUTES.RECEPTIONIST_DASHBOARD}
      demoRoles={['DOCTOR', 'RECEPTIONIST', 'LABORATORY_STAFF']}
      demoTitle="Explore Staff Portals with Demo Credentials"
      resolvingNoticeText="Resolving staff identity..."
      switcherLinks={[
        { to: ROUTES.PATIENT_LOGIN, label: 'Patient Portal Login' },
        { to: ROUTES.DOCTOR_LOGIN, label: 'Doctor Login' },
        { to: ROUTES.RECEPTIONIST_LOGIN, label: 'Receptionist Login' },
        { to: ROUTES.LAB_LOGIN, label: 'Lab Login' },
      ]}
    />
  );
};

export default StaffLoginPage;
