import { ROUTES } from '../../../app/router/routes';
import { apiRequest, createApiPath } from '../../../shared/lib/api/httpClient';

export const authService = {
  async getOAuthProviders() {
    return apiRequest('/api/oauth/providers', {
      method: 'GET',
      authenticated: false,
    });
  },

  getOAuthStartUrl(provider, returnPath = ROUTES.oauthCallback) {
    const params = new URLSearchParams({
      frontend_origin: typeof window !== 'undefined' ? window.location.origin : '',
      return_path: returnPath,
    });
    return createApiPath(`/api/oauth/${provider}/start?${params.toString()}`);
  },

  async exchangeOAuthCode(code) {
    return apiRequest('/api/oauth/exchange', {
      method: 'POST',
      authenticated: false,
      body: { code },
    });
  },

  async register(payload) {
    return apiRequest('/api/register', {
      method: 'POST',
      body: payload,
      authenticated: false,
    });
  },

  async login(payload) {
    const response = await apiRequest('/api/login', {
      method: 'POST',
      body: payload,
      authenticated: false,
    });

    return {
      token: response.session_token || response.access_token,
      user: response.user,
      raw: response,
    };
  },

  async forgotPassword(payload) {
    return apiRequest('/api/forgot-password', {
      method: 'POST',
      body: payload,
      authenticated: false,
    });
  },

  async resetPassword(payload) {
    return apiRequest('/api/reset-password', {
      method: 'POST',
      body: {
        token: payload.token,
        new_password: payload.newPassword || payload.new_password,
      },
      authenticated: false,
    });
  },

  async logout() {
    return apiRequest('/api/logout', { method: 'POST' });
  },

  async getProfile() {
    return apiRequest('/api/profile', { method: 'GET' });
  },

  async getProfileSummary() {
    return apiRequest('/api/profile/summary', { method: 'GET' });
  },

  async updateProfile(payload) {
    return apiRequest('/api/profile', {
      method: 'PUT',
      body: payload,
    });
  },

  async changePassword(payload) {
    return apiRequest('/api/change-password', {
      method: 'POST',
      body: payload,
    });
  },

  async createWebSocketTicket() {
    return apiRequest('/api/realtime/ws-ticket', {
      method: 'POST',
    });
  },
};
