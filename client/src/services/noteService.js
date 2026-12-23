import api from './api';

export const noteService = {
  getNotes: (params = {}) => api.get('/notes', { params }).then((r) => r.data),
  getNoteById: (id) => api.get(`/notes/${id}`).then((r) => r.data),
  createNote: (payload) => api.post('/notes', payload).then((r) => r.data),
  updateNote: (id, payload) => api.put(`/notes/${id}`, payload).then((r) => r.data),
  deleteNote: (id) => api.delete(`/notes/${id}`).then((r) => r.data),
  togglePin: (id) => api.patch(`/notes/${id}/pin`).then((r) => r.data),
  toggleFavourite: (id) => api.patch(`/notes/${id}/favourite`).then((r) => r.data),
};
