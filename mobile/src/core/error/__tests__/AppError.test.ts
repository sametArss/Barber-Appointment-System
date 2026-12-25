import { AxiosError, AxiosHeaders } from 'axios';
import { AppError, normalizeError } from '@/core/error/AppError';

describe('AppError & normalizeError', () => {
  it('returns existing AppError instance as-is', () => {
    const existing = new AppError({ message: 'Özel hata', statusCode: 400 });
    expect(normalizeError(existing)).toBe(existing);
  });

  it('normalizes network error when response is missing', () => {
    const axiosErr = new AxiosError('Network Error');
    const result = normalizeError(axiosErr);

    expect(result.isNetworkError).toBe(true);
    expect(result.statusCode).toBe(0);
    expect(result.message).toContain('Sunucuya ulaşılamıyor');
  });

  it('extracts message and validationErrors from backend ErrorResponseDto', () => {
    const axiosErr = new AxiosError('Bad Request', '400', undefined, undefined, {
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: {
        success: false,
        statusCode: 400,
        message: 'Doğrulama hatası',
        validationErrors: {
          Email: ['Geçerli bir e-posta adresi giriniz.'],
          Password: ['Şifre en az 6 karakter olmalıdır.'],
        },
      },
    });

    const result = normalizeError(axiosErr);

    expect(result.statusCode).toBe(400);
    expect(result.message).toBe('Doğrulama hatası');
    expect(result.validationErrors).toEqual([
      'Geçerli bir e-posta adresi giriniz.',
      'Şifre en az 6 karakter olmalıdır.',
    ]);
  });

  it('marks 401 errors as unauthorized', () => {
    const axiosErr = new AxiosError('Unauthorized', '401', undefined, undefined, {
      status: 401,
      statusText: 'Unauthorized',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { message: 'Oturum süresi doldu.' },
    });

    const result = normalizeError(axiosErr);
    expect(result.isUnauthorized).toBe(true);
    expect(result.statusCode).toBe(401);
  });

  it('handles 429 rate-limit fallback when message is absent', () => {
    const axiosErr = new AxiosError('Too Many Requests', '429', undefined, undefined, {
      status: 429,
      statusText: 'Too Many Requests',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: {},
    });

    const result = normalizeError(axiosErr);
    expect(result.statusCode).toBe(429);
    expect(result.message).toContain('Çok fazla istek');
  });
});
