import * as Notifications from 'expo-notifications';
import { registerForPushNotificationsAsync } from '@/core/notifications/pushService';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(undefined),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  AndroidImportance: { HIGH: 4 },
}));

describe('pushService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns granted=true and Expo push token when permission is granted', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
    (Notifications.getExpoPushTokenAsync as jest.Mock).mockResolvedValue({
      data: 'ExponentPushToken[abc123]',
    });

    const result = await registerForPushNotificationsAsync();
    expect(result).toEqual({ granted: true, expoPushToken: 'ExponentPushToken[abc123]' });
  });

  it('returns granted=false when user denies notification permission', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'undetermined' });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });

    const result = await registerForPushNotificationsAsync();
    expect(result).toEqual({ granted: false, expoPushToken: null });
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });
});
