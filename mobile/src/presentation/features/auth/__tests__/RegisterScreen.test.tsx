import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import type { AuthSessionEntity } from '@/domain/entities/user';
import type { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import { RegisterScreen } from '@/presentation/features/auth/screens/RegisterScreen';
import { useAuthStore } from '@/presentation/store/useAuthStore';

const mockSession: AuthSessionEntity = {
  user: {
    id: 'user-2',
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

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('RegisterScreen', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
  });

  it('registers a valid customer and calls onSuccess', async () => {
    const repo: IAuthRepository = {
      login: jest.fn(),
      register: jest.fn().mockResolvedValue(mockSession),
      logout: jest.fn(),
      forgotPassword: jest.fn(),
      resetPassword: jest.fn(),
    };
    const onSuccess = jest.fn();

    const { getByPlaceholderText, getByTestId } = await renderWithQuery(
      <RegisterScreen repository={repo} onSuccess={onSuccess} />,
    );

    await fireEvent.changeText(getByPlaceholderText('Samet'), 'Samet');
    await fireEvent.changeText(getByPlaceholderText('Arslan'), 'Arslan');
    await fireEvent.changeText(getByPlaceholderText('ornek@mail.com'), 'samet@makasstudio.com');
    await fireEvent.changeText(getByPlaceholderText('0555 123 45 67'), '0555 123 45 67');
    await fireEvent.changeText(getByPlaceholderText('En az 6 karakter'), 'Password123');
    await fireEvent.press(getByTestId('register-submit-button'));

    await waitFor(() => {
      expect(repo.register).toHaveBeenCalledWith({
        firstName: 'Samet',
        lastName: 'Arslan',
        email: 'samet@makasstudio.com',
        phoneNumber: '0555 123 45 67',
        password: 'Password123',
      });
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });
});
