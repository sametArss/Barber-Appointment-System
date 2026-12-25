import React from 'react';
import { useRouter } from 'expo-router';
import { ProfileScreen } from '@/presentation/features/profile/screens/ProfileScreen';

export default function CustomerProfileTab() {
  const router = useRouter();
  return (
    <ProfileScreen
      onOpenNotifications={() => router.push('/(customer)/notifications')}
    />
  );
}
