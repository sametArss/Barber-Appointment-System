import React from 'react';
import { useRouter } from 'expo-router';
import { NotificationsScreen } from '@/presentation/features/notifications/screens/NotificationsScreen';

export default function CustomerNotificationsRoute() {
  const router = useRouter();
  return <NotificationsScreen onBack={() => router.back()} />;
}
