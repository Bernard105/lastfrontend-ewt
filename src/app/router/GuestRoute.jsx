import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../providers/AuthProvider';
import { APP_CONFIG } from '../config/appConfig';
import LoadingScreen from '../../shared/ui/LoadingScreen/LoadingScreen';

export default function GuestRoute({ children }) {
  const { isAuthenticated, hydrating, user } = useAuth();

  if (hydrating) {
    return <LoadingScreen message="Checking your session…" />;
  }

  if (isAuthenticated) {
    return <Navigate to={APP_CONFIG.getDefaultAuthedRoute(user)} replace />;
  }

  return children;
}
