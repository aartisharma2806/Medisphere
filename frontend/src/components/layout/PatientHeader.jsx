import React from 'react';
import WorkspaceHeader from './WorkspaceHeader';

export const PatientHeader = ({ onToggleSidebar }) => (
  <WorkspaceHeader workspace="patient" onToggleSidebar={onToggleSidebar} />
);

export default PatientHeader;
