import axios from 'axios';

export const AUTH_TOKEN_STORAGE_KEY = 'vistula_auth_token';
export const AUTH_USER_STORAGE_KEY = 'vistula_auth_user';

export const apiClient = axios.create({
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let configCache: { apiBaseUrl: string } | null = null;

export const loadConfig = async () => {
  if (configCache) return configCache;
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/config.json');
      configCache = await res.json();
    } catch (e) {
      configCache = { apiBaseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1' };
    }
  } else {
    configCache = { apiBaseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1' };
  }
  return configCache;
};

apiClient.interceptors.request.use(async (config) => {
  const loadedConfig = await loadConfig();
  if (loadedConfig && loadedConfig.apiBaseUrl) {
    config.baseURL = loadedConfig.apiBaseUrl;
  }
  if (typeof window !== 'undefined') {
    const savedToken = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (savedToken && config.headers) {
      config.headers.Authorization = `Bearer ${savedToken}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only clear stored session & redirect if the server explicitly rejected the token with 401
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const requestUrl = String(error.config?.url || '');
      if (!requestUrl.includes('/auth/login')) {
        window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
        window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);
