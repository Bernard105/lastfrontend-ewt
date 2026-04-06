import { ROUTES } from '../router/routes';

export const APP_CONFIG = {
  appName: 'EasyWorkTogether',
  defaultAuthedRoute: ROUTES.workspaces,
  getDefaultAuthedRoute(user) {
    return user?.is_system_admin ? ROUTES.adminOverview : ROUTES.workspaces;
  },
};
