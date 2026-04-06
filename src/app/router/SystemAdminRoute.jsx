import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../providers/AuthProvider';
import { ROUTES } from './routes';
import LoadingScreen from '../../shared/ui/LoadingScreen/LoadingScreen';
import EmptyState from '../../shared/ui/EmptyState/EmptyState';

export default function SystemAdminRoute({ children }) {
  const location = useLocation();
  const { isAuthenticated, hydrating, user } = useAuth();

  if (hydrating) {
    return <LoadingScreen message="Checking platform permissions…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.login} replace state={{ from: location }} />;
  }

  if (!user?.is_system_admin) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px' }}>
        <div style={{ width: 'min(720px, 100%)' }}>
          <EmptyState
            icon="🔒"
            eyebrow="Platform scope required"
            title="System admin access required"
            description="This area is reserved for platform-level administrators. Workspace admins and project-local roles do not have access here."
            action={<Link className="ui-button ui-button-primary" to={ROUTES.workspaces}>Back to workspace hub</Link>}
          />
        </div>
      </div>
    );
  }

  return children;
}
