import axios from 'axios';

function resolveBaseUrl() {
  let raw = (import.meta.env.VITE_API_URL || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim();

  if (!raw) {
    return { baseURL: '/api', configError: null };
  }

  if (raw.startsWith('/')) {
    const cleanPath = raw.replace(/\/+$/, '') || '';
    const baseURL = cleanPath.endsWith('/api') ? cleanPath : `${cleanPath}/api`;
    return { baseURL, configError: null };
  }

  raw = raw.replace(/^(https?:)\/+([^/])/i, '$1//$2');
  if (!/^https?:\/\//i.test(raw)) {
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(raw);
    raw = `${isLocal ? 'http' : 'https'}://${raw}`;
  }

  raw = raw.replace(/\/+$/, '');
  const candidate = raw.endsWith('/api') ? raw : `${raw}/api`;

  try {
    new URL(candidate);
    return { baseURL: candidate, configError: null };
  } catch {
    return {
      baseURL: '/api',
      configError: `Invalid VITE_API_URL ("${import.meta.env.VITE_API_URL}"). Use a full URL like https://your-backend.vercel.app`
    };
  }
}

const { baseURL, configError } = resolveBaseUrl();

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  if (configError) {
    return Promise.reject(new Error(configError));
  }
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
