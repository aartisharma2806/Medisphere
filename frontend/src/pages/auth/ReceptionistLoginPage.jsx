import React from 'react';
import StaffWorkspaceLoginCard from '../../components/forms/StaffWorkspaceLoginCard';
import { ROUTES, USER_ROLES } from '../../utils/constants';

export const ReceptionistLoginPage = () => {
  return (
    <StaffWorkspaceLoginCard
      workspaceBadge="Receptionist & Operations Workspace"
      badgeClassName="badge-receptionist"
      title="Receptionist Login"
      subtitle="Front Desk, Patient Intake & OPD Operations"
      identifierId="receptionist-identifier"
      passwordId="receptionist-password"
      identifierPlaceholder="firstname.lastname.receptionist@medisphere.com or REC-1001"
      identifierHint={
        <>
          Use your provisioned staff login ID or Staff ID (e.g. <code>REC-1001</code>).
        </>
      }
      submitLabel="Sign In to Reception Desk"
      verifyingLabel="Verifying Reception Credentials..."
      deactivatedMessage="Your receptionist account has been deactivated. Please contact hospital administration."
      missingProfileMessage="Unable to verify receptionist account profile from server. Access denied."
      allowedRoles={[USER_ROLES.RECEPTIONIST, USER_ROLES.ADMIN]}
      roleDeniedMessage={(assignedRole) =>
        `Access denied. Receptionist privileges are assigned strictly through authorized server-side staff provisioning. (Current role: ${assignedRole || 'PATIENT'})`
      }
      invalidCredentialsMessage="Invalid receptionist credentials or password."
      defaultRedirect={ROUTES.RECEPTIONIST_DASHBOARD}
      demoRoles={['RECEPTIONIST']}
      resolvingNoticeText="Resolving receptionist staff identifier..."
      activationToggleLabel="New Receptionist? Need Help Activating Account?"
      activationHelpTitle="Newly Invited Receptionist?"
      activationHelpText="Receptionist accounts are provisioned exclusively by Hospital Administration. Use the activation link from your invitation email to set your password before signing in."
      switcherLinks={[
        { to: ROUTES.PATIENT_LOGIN, label: 'Patient Login' },
        { to: ROUTES.DOCTOR_LOGIN, label: 'Doctor Login' },
        { to: ROUTES.LAB_LOGIN, label: 'Laboratory Login' },
      ]}
    />
  );
};

export default ReceptionistLoginPage;
