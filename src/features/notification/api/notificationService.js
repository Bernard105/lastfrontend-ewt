import { apiRequest } from '../../../shared/lib/api/httpClient';

function buildQuery(filter = 'all', limit = 50) {
  const params = new URLSearchParams();
  if (filter && filter !== 'all') params.set('filter', filter);
  if (limit) params.set('limit', String(limit));
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const notificationService = {
  async list(filter = 'all', limit = 50) {
    return apiRequest(`/api/notifications${buildQuery(filter, limit)}`, { method: 'GET' });
  },

  async markAsRead(notificationIds = null) {
    return apiRequest('/api/notifications/read', {
      method: 'POST',
      body: { notification_ids: notificationIds },
    });
  },

  async markSingleAsRead(notificationId) {
    return apiRequest(`/api/notifications/${notificationId}/read`, { method: 'POST' });
  },
};
