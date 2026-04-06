import { apiRequest } from '../../../shared/lib/api/httpClient';

function buildQuery(params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });
  const encoded = query.toString();
  return encoded ? `?${encoded}` : '';
}

export const taskService = {
  async listTasks(workspaceId, params = {}) {
    return apiRequest(`/api/workspaces/${workspaceId}/tasks${buildQuery(params)}`, {
      method: 'GET',
    });
  },

  async createTask(workspaceId, payload) {
    return apiRequest(`/api/workspaces/${workspaceId}/tasks`, {
      method: 'POST',
      body: payload,
    });
  },

  async getTask(taskId) {
    return apiRequest(`/api/tasks/${taskId}`, { method: 'GET' });
  },

  async updateTask(taskId, payload) {
    return apiRequest(`/api/tasks/${taskId}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async voteStoryPoints(taskId, points) {
    return apiRequest(`/api/tasks/${taskId}/story-point-votes`, {
      method: 'POST',
      body: { points },
    });
  },

  async deleteTask(taskId) {
    return apiRequest(`/api/tasks/${taskId}`, { method: 'DELETE' });
  },

  async getWorkspaceStats(workspaceId) {
    return apiRequest(`/api/workspaces/${workspaceId}/stats`, { method: 'GET' });
  },

  async getMyStats(workspaceId) {
    return apiRequest(`/api/workspaces/${workspaceId}/my-stats`, { method: 'GET' });
  },
};
