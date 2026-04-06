import { apiRequest } from '../../../shared/lib/api/httpClient';

export const workspaceService = {
  async listWorkspaces() {
    return apiRequest('/api/workspaces', { method: 'GET' });
  },

  async createWorkspace(payload) {
    return apiRequest('/api/workspaces', {
      method: 'POST',
      body: payload,
    });
  },

  async updateWorkspace(workspaceId, payload) {
    return apiRequest(`/api/workspaces/${workspaceId}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteWorkspace(workspaceId) {
    return apiRequest(`/api/workspaces/${workspaceId}`, {
      method: 'DELETE',
    });
  },

  async listMembers(workspaceId) {
    return apiRequest(`/api/workspaces/${workspaceId}/members`, { method: 'GET' });
  },

  async getMember(workspaceId, memberId) {
    return apiRequest(`/api/workspaces/${workspaceId}/members/${memberId}`, { method: 'GET' });
  },

  async updateMemberRole(workspaceId, memberId, role) {
    return apiRequest(`/api/workspaces/${workspaceId}/members/${memberId}`, {
      method: 'PUT',
      body: { role },
    });
  },

  async removeMember(workspaceId, memberId) {
    return apiRequest(`/api/workspaces/${workspaceId}/members/${memberId}`, {
      method: 'DELETE',
    });
  },

  async transferOwnership(workspaceId, newOwnerUserId) {
    return apiRequest(`/api/workspaces/${workspaceId}/transfer-ownership`, {
      method: 'POST',
      body: { new_owner_user_id: newOwnerUserId },
    });
  },

  async listWorkspaceInvitations(workspaceId) {
    return apiRequest(`/api/workspaces/${workspaceId}/invitations`, { method: 'GET' });
  },

  async createInvitation(workspaceId, payload) {
    return apiRequest(`/api/workspaces/${workspaceId}/invitations`, {
      method: 'POST',
      body: payload,
    });
  },

  async resendInvitation(workspaceId, invitationId) {
    return apiRequest(`/api/workspaces/${workspaceId}/invitations/${invitationId}/resend`, {
      method: 'POST',
    });
  },

  async revokeInvitation(workspaceId, invitationId) {
    return apiRequest(`/api/workspaces/${workspaceId}/invitations/${invitationId}/revoke`, {
      method: 'POST',
    });
  },

  async listPendingInvitations() {
    return apiRequest('/api/invitations/pending', { method: 'GET' });
  },

  async getInvitation(invitationId) {
    return apiRequest(`/api/invitations/${invitationId}`, { method: 'GET' });
  },

  async acceptInvitation(reference) {
    const normalized = typeof reference === 'object' && reference !== null
      ? reference
      : Number.isInteger(Number(reference))
        ? { invitation_id: Number(reference) }
        : { code: String(reference || '').trim() };

    return apiRequest('/api/invitations/accept', {
      method: 'POST',
      body: normalized,
    });
  },

  async declineInvitation(invitationId) {
    return apiRequest(`/api/invitations/${invitationId}/decline`, {
      method: 'POST',
    });
  },

  async listInviteSuggestions(workspaceId) {
    const path = workspaceId
      ? `/api/workspaces/${workspaceId}/invitations/suggestions`
      : '/api/workspaces/invite-suggestions';
    return apiRequest(path, { method: 'GET' });
  },
};
