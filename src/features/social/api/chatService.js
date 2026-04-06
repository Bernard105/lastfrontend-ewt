import { apiRequest } from '../../../shared/lib/api/httpClient';

export const chatService = {
  async listConversations() {
    return apiRequest('/api/chat/conversations', { method: 'GET' });
  },

  async listMessages(userId, limit = 80) {
    return apiRequest(`/api/chat/messages/${userId}?limit=${encodeURIComponent(limit)}`, { method: 'GET' });
  },

  async sendMessage(payload) {
    return apiRequest('/api/chat/messages', {
      method: 'POST',
      body: payload,
    });
  },

  async markConversationRead(userId) {
    return apiRequest(`/api/chat/conversations/${userId}/read`, { method: 'POST' });
  },
};
