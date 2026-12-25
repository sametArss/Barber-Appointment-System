import React from 'react';
import { useRouter } from 'expo-router';
import { MyAppointmentsScreen } from '@/presentation/features/appointments/screens/MyAppointmentsScreen';

export default function CustomerAppointmentsTab() {
  const router = useRouter();
  return (
    <MyAppointmentsScreen onOpenExplore={() => router.push('/(customer)/(tabs)/explore')} />
  );
}
