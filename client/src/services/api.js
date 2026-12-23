import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ECONNABORTED') return 'Request timed out. Please check your connection.';
  if (error?.message === 'Network Error') return 'Unable to reach the server. Please verify the API is running.';
  if (
    error?.response &&
    [500, 502, 503, 504].includes(error.response.status) &&
    typeof error.response.data !== 'object'
  ) {
    return 'Unable to reach the backend API on port 5000. Please start the server with: npm run dev:server';
  }
  return fallback;
};

export default api;
