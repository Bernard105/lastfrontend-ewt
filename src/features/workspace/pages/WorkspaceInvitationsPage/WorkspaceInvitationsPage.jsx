import React from 'react';
import { Navigate } from 'react-router-dom';
import { ROUTES } from '../../../../app/router/routes';

export default function WorkspaceInvitationsPage() {
  return <Navigate to={`${ROUTES.workspaces}?panel=access`} replace />;
}
