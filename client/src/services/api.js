import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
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
  (response) => response,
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
