import { Platform } from 'react-native';

const DEFAULT_API_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';

export const ENV = {
  API_BASE_URL: (process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_API_URL).replace(/\/$/, ''),
  REQUEST_TIMEOUT_MS: 15000,
} as const;

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${ENV.API_BASE_URL}${normalizedPath}`;
}
