import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: automatically attaches JWT token and caller timezone
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      if (typeof config.headers?.delete === 'function') {
        config.headers.delete('Content-Type');
      } else if (config.headers) {
        delete config.headers['Content-Type'];
      }
    }
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        config.headers['X-Timezone'] = tz;
      }
    } catch (_) {
      // ignore if browser lacks Intl timezone
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handles error status codes
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      // If 401 Unauthorized, token might be invalid/expired
      if (error.response.status === 401) {
        const currentPath = window.location.pathname;
        if (currentPath !== '/login' && currentPath !== '/register') {
          // localStorage.removeItem('token');
          // localStorage.removeItem('user');
        }
      }
      let message = error.response.data?.message;
      if (!message && error.response.data?.errors) {
        if (typeof error.response.data.errors === 'object') {
          message = Object.values(error.response.data.errors).join(', ');
        }
      }
      if (!message) {
        message = error.response.data?.error ||
                  (typeof error.response.data === 'string' ? error.response.data : 'An unexpected error occurred.');
      }
      return Promise.reject(new Error(message));
    }
    return Promise.reject(new Error('Network error. Backend server may be offline.'));
  }
);

export default api;
