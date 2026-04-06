import { apiRequest } from '../../../shared/lib/api/httpClient';

export const friendService = {
  async list() {
    return apiRequest('/api/friends', { method: 'GET' });
  },

  async search(query) {
    const search = String(query || '').trim();
    if (!search) return { results: [] };
    return apiRequest(`/api/friends/search?q=${encodeURIComponent(search)}`, { method: 'GET' });
  },

  async sendRequest(receiverId) {
    return apiRequest('/api/friends/requests', {
      method: 'POST',
      body: { receiver_id: receiverId },
    });
  },

  async acceptRequest(requestId) {
    return apiRequest(`/api/friends/requests/${requestId}/accept`, { method: 'POST' });
  },

  async declineRequest(requestId) {
    return apiRequest(`/api/friends/requests/${requestId}/decline`, { method: 'POST' });
  },

  async cancelRequest(requestId) {
    return apiRequest(`/api/friends/requests/${requestId}/cancel`, { method: 'POST' });
  },
};
