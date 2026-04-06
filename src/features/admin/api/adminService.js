import { apiRequest } from '../../../shared/lib/api/httpClient';

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });
  const encoded = query.toString();
  return encoded ? `?${encoded}` : '';
}

export const adminService = {
  async getOverview() {
    return apiRequest('/api/admin/overview', { method: 'GET' });
  },

  async listUsers(params = {}) {
    return apiRequest(`/api/admin/users${buildQuery(params)}`, { method: 'GET' });
  },

  async setSystemAdmin(userId, isSystemAdmin) {
    return apiRequest(`/api/admin/users/${userId}/system-admin`, {
      method: 'PUT',
      body: { is_system_admin: isSystemAdmin },
    });
  },

  async listWorkspaces(params = {}) {
    return apiRequest(`/api/admin/workspaces${buildQuery(params)}`, { method: 'GET' });
  },

  async listTasks(params = {}) {
    return apiRequest(`/api/admin/tasks${buildQuery(params)}`, { method: 'GET' });
  },

  async listActivity(params = {}) {
    return apiRequest(`/api/admin/activity${buildQuery(params)}`, { method: 'GET' });
  },
};
