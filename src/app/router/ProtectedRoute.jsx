import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../providers/AuthProvider';
import { ROUTES } from './routes';
import LoadingScreen from '../../shared/ui/LoadingScreen/LoadingScreen';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const { isAuthenticated, hydrating } = useAuth();

  if (hydrating) {
    return <LoadingScreen message="Restoring your session…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.login} replace state={{ from: location }} />;
  }

  return children;
}
