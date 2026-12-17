import axios from 'axios';

const DEFAULT_VERCEL_API = 'https://vehicle-service-management-system-a.vercel.app/api';

function resolveBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (raw) {
    return raw.endsWith('/api') ? raw : `${raw}/api`;
  }
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app')) {
    return DEFAULT_VERCEL_API;
  }
  return '/api';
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
