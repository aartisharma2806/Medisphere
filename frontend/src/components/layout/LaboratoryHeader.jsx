import React from 'react';
import WorkspaceHeader from './WorkspaceHeader';

export const LaboratoryHeader = ({ onToggleSidebar }) => (
  <WorkspaceHeader workspace="laboratory" onToggleSidebar={onToggleSidebar} />
);

export default LaboratoryHeader;
