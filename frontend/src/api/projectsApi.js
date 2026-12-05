import { apiRequest } from './client.js';

export const projectsApi = {
  list: () => apiRequest('/projects'),
  get: (id) => apiRequest(`/projects/${id}`),
  create: (payload) =>
    apiRequest('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    apiRequest(`/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    apiRequest(`/projects/${id}`, {
      method: 'DELETE',
    }),
  analyze: (id, payload = {}) =>
    apiRequest(`/projects/${id}/analyze`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  toggleRequirementInBrief: (id, reqId) =>
    apiRequest(`/projects/${id}/requirements/${encodeURIComponent(reqId)}/toggle-brief`, {
      method: 'PATCH',
    }),
  toggleQuestion: (id, questionId) =>
    apiRequest(`/projects/${id}/questions/${encodeURIComponent(questionId)}/toggle`, {
      method: 'PATCH',
    }),
  updateBrief: (id, payload) =>
    apiRequest(`/projects/${id}/brief`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  addChecklistItem: (id, title) =>
    apiRequest(`/projects/${id}/checklist`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),
  toggleChecklistItem: (id, itemId, completed) =>
    apiRequest(`/projects/${id}/checklist/${encodeURIComponent(itemId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    }),
  compareResponse: (id, payload) =>
    apiRequest(`/projects/${id}/compare`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resolveComparison: (id, decisions) =>
    apiRequest(`/projects/${id}/compare/resolve`, {
      method: 'POST',
      body: JSON.stringify({ decisions }),
    }),
};
