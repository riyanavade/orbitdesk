import api from './api';

export const analyticsService = {
  getDashboard: () => api.get('/analytics/dashboard').then((r) => r.data),
  getWeekly: () => api.get('/analytics/weekly').then((r) => r.data),
  getProductivity: () => api.get('/analytics/productivity').then((r) => r.data),
};
