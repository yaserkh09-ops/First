import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Attach auth token from localStorage on every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('ara_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 — redirect to login
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ara_token');
      localStorage.removeItem('ara_refresh_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
