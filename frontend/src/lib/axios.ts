import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/useAuthStore';
import type { DataResult } from '@/types/api';
import type { LoginResponse, RefreshTokenRequest } from '@/types/auth';

export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:5000');

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface FailedQueueItem {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}

const AUTH_ENDPOINTS_WITHOUT_REFRESH = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/google',
  '/api/auth/logout',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/auth/refresh-token',
];

let isRefreshing = false;
let failedQueue: FailedQueueItem[] = [];

const generateCorrelationId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

const processQueue = (error: unknown, token: string | null = null): void => {
  failedQueue.forEach((item) => {
    if (error || !token) {
      item.reject(error ?? new Error('Oturum yenilenemedi.'));
    } else {
      item.resolve(token);
    }
  });
  failedQueue = [];
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const correlationId = generateCorrelationId();
    config.headers.set('X-Correlation-ID', correlationId);

    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }

    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url ?? '';
    const isAuthEndpoint = AUTH_ENDPOINTS_WITHOUT_REFRESH.some((path) =>
      requestUrl.includes(path),
    );

    if (isAuthEndpoint || originalRequest._retry) {
      return Promise.reject(error);
    }

    const { refreshToken, updateTokens, logout } = useAuthStore.getState();
    if (!refreshToken) {
      logout();
      return Promise.reject(error);
    }

    if (isRefreshing) {
      originalRequest._retry = true;
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((newToken) => {
        originalRequest.headers.set('Authorization', `Bearer ${newToken}`);
        return apiClient(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const executeRefresh = async (): Promise<string> => {
        // Başka bir sekme biz beklerken token'ı zaten yenilediyse yeni token'ı kullan
        const latestState = useAuthStore.getState();
        if (latestState.accessToken && latestState.refreshToken && latestState.refreshToken !== refreshToken) {
          return latestState.accessToken;
        }

        const payload: RefreshTokenRequest = { refreshToken: latestState.refreshToken ?? refreshToken };
        const response = await axios.post<DataResult<LoginResponse>>(
          `${API_BASE_URL}/api/auth/refresh-token`,
          payload,
          {
            headers: {
              'Content-Type': 'application/json',
              'X-Correlation-ID': generateCorrelationId(),
            },
            timeout: 15000,
          },
        );

        const authData = response.data?.data;
        if (!response.data?.success || !authData?.accessToken) {
          throw new Error(response.data?.message || 'Token yenileme başarısız.');
        }

        updateTokens(authData);
        return authData.accessToken;
      };

      const newAccessToken =
        typeof navigator !== 'undefined' && navigator.locks
          ? await navigator.locks.request('barberbooking-token-refresh', executeRefresh)
          : await executeRefresh();

      processQueue(null, newAccessToken);

      originalRequest.headers.set('Authorization', `Bearer ${newAccessToken}`);
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      logout();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default apiClient;

