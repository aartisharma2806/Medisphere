import React from 'react';
import WorkspaceHeader from './WorkspaceHeader';

export const DoctorHeader = ({ onToggleSidebar }) => (
  <WorkspaceHeader workspace="doctor" onToggleSidebar={onToggleSidebar} />
);

export default DoctorHeader;
