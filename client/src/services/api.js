import axios from 'axios';

function resolveBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '/api';
  if (raw.endsWith('/api')) return raw;
  return `${raw}/api`;
}

const api = axios.create({
  baseURL: resolveBaseUrl(),
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('apexdrive_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (typeof response.data === 'string' && response.data.includes('<!doctype html')) {
      return Promise.reject(
        new Error('Backend API URL is not configured. Set VITE_API_URL on your frontend deployment.')
      );
    }
    return response;
  },
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred.';
    if (error.response?.status === 401 && window.location.pathname !== '/login') {
      localStorage.removeItem('apexdrive_token');
      localStorage.removeItem('apexdrive_user');
    }
    return Promise.reject(new Error(message));
  }
);

export default api;
