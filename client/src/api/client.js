import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export const TOKEN_KEY = '@handbooknuk_access_token';
export const REFRESH_KEY = '@handbooknuk_refresh_token';
export const USER_KEY = '@handbooknuk_user_data';

// Auto-detect Metro host IP when running in Expo Go on a physical device
// so LAN IP changes (DHCP) do not break API connectivity.
const getExpoHostUrl = () => {
  if (Platform.OS === 'web') return null;
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants.manifest?.debuggerHost;
  if (!hostUri) return null;
  const host = hostUri.split(':')[0];
  if (!host || host.includes('exp.direct') || host === 'localhost' || host === '127.0.0.1') {
    return null;
  }
  return `http://${host}:8000/api/v1`;
};

const FALLBACK_API_URL = Platform.select({
  android: 'http://10.0.2.2:8000/api/v1',
  ios: 'http://localhost:8000/api/v1',
  default: 'http://localhost:8000/api/v1',
});

export const DEFAULT_API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  getExpoHostUrl() ||
  FALLBACK_API_URL
).replace(/\/+$/, '');

const api = axios.create({
  baseURL: DEFAULT_API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let authFailureHandler = null;
let refreshPromise = null;

export const setAuthFailureHandler = (handler) => {
  authFailureHandler = handler;
};

const clearStoredAuth = async () => {
  await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_KEY, USER_KEY]);
};

// Attach JWT access token automatically to requests
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {}
    return config;
  },
  (error) => Promise.reject(error)
);

const isAuthEndpoint = (url = '') =>
  url.includes('/auth/login/') ||
  url.includes('/auth/register/') ||
  url.includes('/auth/token/refresh/');

const refreshAccessToken = async () => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = await AsyncStorage.getItem(REFRESH_KEY);
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      // Use a bare axios call so this request never triggers the response interceptor
      const res = await axios.post(
        `${DEFAULT_API_URL}/auth/token/refresh/`,
        { refresh: refreshToken },
        { timeout: 15000, headers: { 'Content-Type': 'application/json' } }
      );

      const { access, refresh } = res.data || {};
      if (!access) {
        throw new Error('Invalid refresh response');
      }

      await AsyncStorage.setItem(TOKEN_KEY, access);
      if (refresh) {
        await AsyncStorage.setItem(REFRESH_KEY, refresh);
      }

      return access;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

// Automatically refresh expired access tokens once on HTTP 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isAuthEndpoint(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const newAccessToken = await refreshAccessToken();
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      await clearStoredAuth();
      if (typeof authFailureHandler === 'function') {
        authFailureHandler();
      }
      return Promise.reject(refreshError);
    }
  }
);

export default api;
