import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ICustomerRepository } from '@/domain/repositories/ICustomerRepository';
import { NotificationsScreen } from '@/presentation/features/notifications/screens/NotificationsScreen';

function createMockCustomerRepo(
  overrides?: Partial<ICustomerRepository>,
): ICustomerRepository {
  return {
    getMyAppointments: jest.fn().mockResolvedValue([]),
    cancelAppointment: jest.fn().mockResolvedValue(undefined),
    createReview: jest.fn(),
    getMyFavorites: jest.fn().mockResolvedValue([]),
    removeFavorite: jest.fn().mockResolvedValue(undefined),
    getNotifications: jest.fn().mockResolvedValue([
      {
        id: 'n1',
        userId: 'u1',
        type: 1,
        typeName: 'Reminder',
        title: 'Randevu Hatırlatma',
        message: 'Yarın saat 10:00 randevunuz var.',
        isRead: false,
        readAt: null,
        relatedEntityId: null,
        createdDate: '2026-12-25T10:00:00',
      },
    ]),
    getUnreadCount: jest.fn().mockResolvedValue(1),
    markNotificationRead: jest.fn().mockResolvedValue(undefined),
    markAllNotificationsRead: jest.fn().mockResolvedValue(undefined),
    getMyProfile: jest.fn(),
    updateMyProfile: jest.fn().mockResolvedValue(undefined),
    changePassword: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('NotificationsScreen', () => {
  it('renders notifications and calls markAllNotificationsRead', async () => {
    const repo = createMockCustomerRepo();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { findByText, findByTestId } = await render(
      <QueryClientProvider client={client}>
        <NotificationsScreen onBack={jest.fn()} repository={repo} />
      </QueryClientProvider>,
    );

    expect(await findByText('Randevu Hatırlatma')).toBeTruthy();
    const markAllBtn = await findByTestId('mark-all-read-btn');
    await fireEvent.press(markAllBtn);

    await waitFor(() => {
      expect(repo.markAllNotificationsRead).toHaveBeenCalledTimes(1);
    });
  });
});
