import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { AppError } from '@/core/error/AppError';
import type { AuthSessionEntity } from '@/domain/entities/user';
import type { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import { LoginScreen } from '@/presentation/features/auth/screens/LoginScreen';
import { useAuthStore } from '@/presentation/store/useAuthStore';

const mockSession: AuthSessionEntity = {
  user: {
    id: 'user-1',
    fullName: 'Samet Arslan',
    email: 'samet@makasstudio.com',
    phoneNumber: '05551234567',
    roles: ['Customer'],
    businessId: null,
  },
  accessToken: 'jwt-access',
  refreshToken: 'jwt-refresh',
  accessTokenExpiresAt: '2026-12-26T00:00:00Z',
  refreshTokenExpiresAt: '2027-01-25T00:00:00Z',
};

function createMockRepo(overrides?: Partial<IAuthRepository>): IAuthRepository {
  return {
    login: jest.fn().mockResolvedValue(mockSession),
    register: jest.fn().mockResolvedValue(mockSession),
    logout: jest.fn().mockResolvedValue(undefined),
    forgotPassword: jest.fn().mockResolvedValue('Kod gönderildi'),
    resetPassword: jest.fn().mockResolvedValue('Şifre güncellendi'),
    ...overrides,
  };
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('LoginScreen', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
  });

  it('shows validation errors on empty submit without calling repository', async () => {
    const repo = createMockRepo();
    const { getByTestId, getByText } = await renderWithQuery(<LoginScreen repository={repo} />);

    await fireEvent.press(getByTestId('login-submit-button'));

    expect(getByText('E-posta adresi zorunludur.')).toBeTruthy();
    expect(getByText('Şifre zorunludur.')).toBeTruthy();
    expect(repo.login).not.toHaveBeenCalled();
  });

  it('logs in successfully, persists session in store, and triggers onSuccess', async () => {
    const repo = createMockRepo();
    const onSuccess = jest.fn();
    const { getByPlaceholderText, getByTestId } = await renderWithQuery(
      <LoginScreen repository={repo} onSuccess={onSuccess} />,
    );

    await fireEvent.changeText(getByPlaceholderText('ornek@mail.com'), 'samet@makasstudio.com');
    await fireEvent.changeText(getByPlaceholderText('••••••••'), 'Password123');
    await fireEvent.press(getByTestId('login-submit-button'));

    await waitFor(() => {
      expect(repo.login).toHaveBeenCalledWith({
        email: 'samet@makasstudio.com',
        password: 'Password123',
      });
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
      expect(useAuthStore.getState().user?.email).toBe('samet@makasstudio.com');
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('displays server error banner when login fails with 401 AppError', async () => {
    const repo = createMockRepo({
      login: jest.fn().mockRejectedValue(
        new AppError({ message: 'E-posta veya şifre hatalı.', statusCode: 401 }),
      ),
    });

    const { getByPlaceholderText, getByTestId, findByTestId } = await renderWithQuery(
      <LoginScreen repository={repo} />,
    );

    await fireEvent.changeText(getByPlaceholderText('ornek@mail.com'), 'samet@makasstudio.com');
    await fireEvent.changeText(getByPlaceholderText('••••••••'), 'WrongPass1');
    await fireEvent.press(getByTestId('login-submit-button'));

    const errorBanner = await findByTestId('login-server-error');
    expect(errorBanner).toBeTruthy();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
