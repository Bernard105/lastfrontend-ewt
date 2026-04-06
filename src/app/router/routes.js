export const ROUTES = {
  home: '/',
  dashboard: '/dashboard',
  tasks: '/tasks',
  analytics: '/analytics',
  adminOverview: '/admin',
  adminUsers: '/admin/users',
  adminWorkspaces: '/admin/workspaces',
  adminTasks: '/admin/tasks',
  adminActivity: '/admin/activity',
  members: '/members',
  invitations: '/invitations',
  workspaces: '/workspaces',
  workspaceSelector: '/workspaces',
  profile: '/profile',
  workspaceSetup: '/profile',
  workspaceSetupLegacy: '/setup',
  workspaceInvitations: '/invitations',
  workspaceMembers: '/members',
  register: '/register',
  login: '/login',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  oauthCallback: '/oauth/callback',
};

export const WORKSPACE_TOP_NAV = [
  { label: 'dashboard', to: ROUTES.dashboard, end: true },
  { label: 'tasks', to: ROUTES.tasks },
  { label: 'workspaces', to: ROUTES.workspaces },
  { label: 'analytics', to: ROUTES.analytics },
];


export const SYSTEM_ADMIN_NAV = [
  { label: 'Overview', to: ROUTES.adminOverview, end: true, hint: 'Global KPIs & charts' },
  { label: 'Users', to: ROUTES.adminUsers, hint: 'System admin access & user footprint' },
  { label: 'Workspaces', to: ROUTES.adminWorkspaces, hint: 'Cross-platform workspace inventory' },
  { label: 'Tasks', to: ROUTES.adminTasks, hint: 'Global operational task ledger' },
  { label: 'Activity', to: ROUTES.adminActivity, hint: 'Derived platform event stream' },
];
