import { apiRequest, createApiPath } from '../../../shared/lib/api/httpClient';

async function sendFile(path, file) {
  const formData = new FormData();
  formData.append('file', file);
  return apiRequest(path, {
    method: 'POST',
    body: formData,
  });
}

export const uploadService = {
  async uploadAsset(file) {
    return sendFile('/api/uploads', file);
  },

  async uploadTaskAttachment(taskId, file) {
    return sendFile(`/api/tasks/${taskId}/attachments`, file);
  },

  resolveUrl(path) {
    return path ? createApiPath(path) : '';
  },
};
