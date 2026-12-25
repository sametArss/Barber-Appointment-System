import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import { ENV } from '@/core/config/env';
import type { DataResultDto } from '@/data/dtos/api.dto';
import type { Role } from '@/domain/entities/user';

export interface RefreshAuthResponseDto {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  userId: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  roles: Role[];
  businessId: string | null;
}

export interface ApiAuthBridge {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  onTokensRefreshed: (dto: RefreshAuthResponseDto) => void;
  onAuthFailed: () => void;
}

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

export function generateCorrelationId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createApiClient(
  authBridge: ApiAuthBridge,
  options?: {
    baseURL?: string;
    timeout?: number;
    refreshExecutor?: (refreshToken: string) => Promise<RefreshAuthResponseDto>;
  },
): AxiosInstance {
  const baseURL = options?.baseURL ?? ENV.API_BASE_URL;
  const timeout = options?.timeout ?? ENV.REQUEST_TIMEOUT_MS;

  const client = axios.create({
    baseURL,
    timeout,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  let isRefreshing = false;
  let failedQueue: FailedQueueItem[] = [];

  const flushQueue = (error: unknown, token: string | null = null): void => {
    failedQueue.forEach((item) => {
      if (error || !token) {
        item.reject(error ?? new Error('Oturum yenilenemedi.'));
      } else {
        item.resolve(token);
      }
    });
    failedQueue = [];
  };

  const defaultRefreshExecutor = async (refreshToken: string): Promise<RefreshAuthResponseDto> => {
    const response = await axios.post<DataResultDto<RefreshAuthResponseDto>>(
      `${baseURL}/api/auth/refresh-token`,
      { refreshToken },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-Correlation-ID': generateCorrelationId(),
        },
        timeout,
      },
    );

    const authData = response.data?.data;
    if (!response.data?.success || !authData?.accessToken) {
      throw new Error(response.data?.message || 'Token yenileme başarısız.');
    }
    return authData;
  };

  const executeRefresh = options?.refreshExecutor ?? defaultRefreshExecutor;

  client.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      config.headers.set('X-Correlation-ID', generateCorrelationId());
      const token = authBridge.getAccessToken();
      if (token) {
        config.headers.set('Authorization', `Bearer ${token}`);
      }
      return config;
    },
    (error: AxiosError) => Promise.reject(error),
  );

  client.interceptors.response.use(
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

      const currentRefreshToken = authBridge.getRefreshToken();
      if (!currentRefreshToken) {
        authBridge.onAuthFailed();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        originalRequest._retry = true;
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.set('Authorization', `Bearer ${newToken}`);
          return client(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshed = await executeRefresh(currentRefreshToken);
        authBridge.onTokensRefreshed(refreshed);
        flushQueue(null, refreshed.accessToken);
        originalRequest.headers.set('Authorization', `Bearer ${refreshed.accessToken}`);
        return client(originalRequest);
      } catch (refreshError) {
        flushQueue(refreshError, null);
        authBridge.onAuthFailed();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    },
  );

  return client;
}
