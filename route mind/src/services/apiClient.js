import axios from 'axios';
import { API_BASE_URL, isProduction } from '../constants/app';
import { getErrorMessage } from '../utils/errorHandler';
import { STORAGE_KEYS } from '../constants/storage';

/**
 * Central Axios instance with interceptors for auth, logging, and errors.
 */

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!isProduction) {
      // eslint-disable-next-line no-console
      console.warn('[API Error]', getErrorMessage(error));
    }

    // Handle 401 unauthorized
    if (error.response?.status === 401) {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
