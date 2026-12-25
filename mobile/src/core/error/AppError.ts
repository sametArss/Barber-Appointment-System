import axios from 'axios';

export interface ApiErrorPayload {
  success?: boolean;
  message?: string;
  statusCode?: number;
  errors?: string[] | Record<string, string[]> | null;
  validationErrors?: Record<string, string[]> | null;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly validationErrors: string[];
  public readonly isNetworkError: boolean;
  public readonly isUnauthorized: boolean;

  constructor(params: {
    message: string;
    statusCode?: number;
    validationErrors?: string[];
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = 'AppError';
    this.statusCode = params.statusCode ?? 0;
    this.validationErrors = params.validationErrors ?? [];
    this.isNetworkError = params.isNetworkError ?? false;
    this.isUnauthorized = this.statusCode === 401;
  }
}

function extractValidationErrors(
  errors?: string[] | Record<string, string[]> | null,
  validationErrors?: Record<string, string[]> | null,
): string[] {
  const collected: string[] = [];
  if (Array.isArray(errors)) {
    collected.push(...errors.filter((item): item is string => typeof item === 'string' && item.trim().length > 0));
  } else if (errors && typeof errors === 'object') {
    collected.push(
      ...Object.values(errors)
        .flat()
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0),
    );
  }
  if (validationErrors && typeof validationErrors === 'object') {
    collected.push(
      ...Object.values(validationErrors)
        .flat()
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0),
    );
  }
  return Array.from(new Set(collected));
}

export function normalizeError(
  error: unknown,
  fallbackMessage = 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.',
): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const statusCode = error.response?.status ?? 0;
    const data = error.response?.data;
    const validationErrors = extractValidationErrors(data?.errors, data?.validationErrors);

    if (!error.response) {
      return new AppError({
        message: 'Sunucuya ulaşılamıyor. İnternet bağlantınızı kontrol edin.',
        statusCode: 0,
        isNetworkError: true,
      });
    }

    const message =
      (typeof data?.message === 'string' && data.message.trim().length > 0
        ? data.message.trim()
        : null) ??
      validationErrors[0] ??
      (statusCode === 429
        ? 'Çok fazla istek gönderdiniz. Lütfen kısa bir süre bekleyin.'
        : fallbackMessage);

    return new AppError({
      message,
      statusCode,
      validationErrors,
    });
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new AppError({ message: error.message });
  }

  return new AppError({ message: fallbackMessage });
}
