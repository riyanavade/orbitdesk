import api from './api';

export const focusService = {
  start: (payload) => api.post('/focus/start', payload).then((r) => r.data),
  pause: (id) => api.post(`/focus/${id}/pause`).then((r) => r.data),
  resume: (id) => api.post(`/focus/${id}/resume`).then((r) => r.data),
  complete: (id, payload) => api.post(`/focus/${id}/complete`, payload).then((r) => r.data),
  getActive: () => api.get('/focus/active').then((r) => r.data),
  getSessions: (params = {}) => api.get('/focus', { params }).then((r) => r.data),
  getSummary: () => api.get('/focus/summary').then((r) => r.data),
};
