import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ICustomerRepository } from '@/domain/repositories/ICustomerRepository';
import { ProfileScreen } from '@/presentation/features/profile/screens/ProfileScreen';
import { useAuthStore } from '@/presentation/store/useAuthStore';

describe('ProfileScreen', () => {
  beforeEach(() => {
    useAuthStore.getState().setSession({
      user: {
        id: 'u1',
        fullName: 'Samet Arslan',
        email: 'samet@makasstudio.com',
        phoneNumber: '05551234567',
        roles: ['Customer'],
        businessId: null,
      },
      accessToken: 'tok',
      refreshToken: 'ref',
      accessTokenExpiresAt: '2026-12-26T00:00:00Z',
      refreshTokenExpiresAt: '2027-01-25T00:00:00Z',
    });
  });

  it('loads profile stats and updates customer profile', async () => {
    const repo: ICustomerRepository = {
      getMyAppointments: jest.fn().mockResolvedValue([]),
      cancelAppointment: jest.fn(),
      createReview: jest.fn(),
      getMyFavorites: jest.fn().mockResolvedValue([]),
      removeFavorite: jest.fn(),
      getNotifications: jest.fn().mockResolvedValue([]),
      getUnreadCount: jest.fn().mockResolvedValue(2),
      markNotificationRead: jest.fn(),
      markAllNotificationsRead: jest.fn(),
      getMyProfile: jest.fn().mockResolvedValue({
        id: 'u1',
        firstName: 'Samet',
        lastName: 'Arslan',
        email: 'samet@makasstudio.com',
        phoneNumber: '05551234567',
        totalAppointments: 8,
        completedAppointments: 6,
        activePenalties: 0,
        isRestricted: false,
      }),
      updateMyProfile: jest.fn().mockResolvedValue(undefined),
      changePassword: jest.fn(),
    };

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { findByText, getByTestId } = await render(
      <QueryClientProvider client={client}>
        <ProfileScreen onOpenNotifications={jest.fn()} repository={repo} />
      </QueryClientProvider>,
    );

    expect(await findByText('8')).toBeTruthy();
    await fireEvent.press(getByTestId('profile-save-btn'));

    await waitFor(() => {
      expect(repo.updateMyProfile).toHaveBeenCalledWith({
        firstName: 'Samet',
        lastName: 'Arslan',
        phoneNumber: '05551234567',
      });
    });
    expect(await findByText('Profil bilgilerin güncellendi.')).toBeTruthy();
  });
});
