import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from './router/routes';
import EnterpriseLandingPage from '../features/landing/pages/EnterpriseLandingPage/EnterpriseLandingPage';
import DashboardOverviewPage from '../features/dashboard/pages/DashboardOverviewPage/DashboardOverviewPage';
import TaskManagementPage from '../features/task/pages/TaskManagementPage/TaskManagementPage';
import WorkspaceSelectorPage from '../features/workspace/pages/WorkspaceSelectorPage/WorkspaceSelectorPage';
import WorkspaceMembersPage from '../features/workspace/pages/WorkspaceMembersPage/WorkspaceMembersPage';
import WorkspaceInvitationsPage from '../features/workspace/pages/WorkspaceInvitationsPage/WorkspaceInvitationsPage';
import WorkspaceSetupPage from '../features/workspace/pages/WorkspaceSetupPage/WorkspaceSetupPage';
import AnalyticsPage from '../features/analytics/pages/AnalyticsPage/AnalyticsPage';
import AdminOverviewPage from '../features/admin/pages/AdminOverviewPage/AdminOverviewPage';
import AdminUsersPage from '../features/admin/pages/AdminUsersPage/AdminUsersPage';
import AdminWorkspacesPage from '../features/admin/pages/AdminWorkspacesPage/AdminWorkspacesPage';
import AdminTasksPage from '../features/admin/pages/AdminTasksPage/AdminTasksPage';
import AdminActivityPage from '../features/admin/pages/AdminActivityPage/AdminActivityPage';
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage/ForgotPasswordPage';
import { LoginPage } from '../features/auth/pages/LoginPage/LoginPage';
import { OAuthCallbackPage } from '../features/auth/pages/OAuthCallbackPage/OAuthCallbackPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage/RegisterPage';
import { ResetPasswordPage } from '../features/auth/pages/ResetPasswordPage/ResetPasswordPage';
import { AuthProvider } from './providers/AuthProvider';
import { ThemeProvider } from './providers/ThemeProvider';
import { WorkspaceProvider } from './providers/WorkspaceProvider';
import { RealtimeProvider } from './providers/RealtimeProvider';
import { LanguageProvider } from './providers/LanguageProvider';
import ProtectedRoute from './router/ProtectedRoute';
import SystemAdminRoute from './router/SystemAdminRoute';
import GuestRoute from './router/GuestRoute';
import { ToastProvider } from '../shared/ui/ToastProvider/ToastProvider';
import { ConfirmDialogProvider } from '../shared/ui/ConfirmDialogProvider/ConfirmDialogProvider';

export default function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <ToastProvider>
          <ConfirmDialogProvider>
            <AuthProvider>
              <WorkspaceProvider>
                <RealtimeProvider>
                  <Routes>
                    <Route path={ROUTES.home} element={<EnterpriseLandingPage />} />
                    <Route path={ROUTES.dashboard} element={<ProtectedRoute><DashboardOverviewPage /></ProtectedRoute>} />
                    <Route path={ROUTES.tasks} element={<ProtectedRoute><TaskManagementPage /></ProtectedRoute>} />
                    <Route path={ROUTES.analytics} element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
                    <Route path={ROUTES.adminOverview} element={<SystemAdminRoute><AdminOverviewPage /></SystemAdminRoute>} />
                    <Route path={ROUTES.adminUsers} element={<SystemAdminRoute><AdminUsersPage /></SystemAdminRoute>} />
                    <Route path={ROUTES.adminWorkspaces} element={<SystemAdminRoute><AdminWorkspacesPage /></SystemAdminRoute>} />
                    <Route path={ROUTES.adminTasks} element={<SystemAdminRoute><AdminTasksPage /></SystemAdminRoute>} />
                    <Route path={ROUTES.adminActivity} element={<SystemAdminRoute><AdminActivityPage /></SystemAdminRoute>} />
                    <Route path={ROUTES.members} element={<ProtectedRoute><WorkspaceMembersPage /></ProtectedRoute>} />
                    <Route path={ROUTES.invitations} element={<ProtectedRoute><WorkspaceInvitationsPage /></ProtectedRoute>} />
                    <Route path={ROUTES.workspaceSelector} element={<ProtectedRoute><WorkspaceSelectorPage /></ProtectedRoute>} />
                    <Route path={ROUTES.profile} element={<ProtectedRoute><WorkspaceSetupPage /></ProtectedRoute>} />
                    <Route path={ROUTES.workspaceSetupLegacy} element={<ProtectedRoute><WorkspaceSetupPage /></ProtectedRoute>} />
                    <Route path={ROUTES.register} element={<GuestRoute><RegisterPage /></GuestRoute>} />
                    <Route path={ROUTES.login} element={<GuestRoute><LoginPage /></GuestRoute>} />
                    <Route path={ROUTES.forgotPassword} element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
                    <Route path={ROUTES.resetPassword} element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />
                    <Route path={ROUTES.oauthCallback} element={<OAuthCallbackPage />} />
                    <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
                  </Routes>
                </RealtimeProvider>
              </WorkspaceProvider>
            </AuthProvider>
          </ConfirmDialogProvider>
        </ToastProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}
