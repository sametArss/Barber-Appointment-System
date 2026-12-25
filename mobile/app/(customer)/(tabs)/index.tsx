import React from 'react';
import { useRouter } from 'expo-router';
import { HomeScreen } from '@/presentation/features/explore/screens/HomeScreen';

export default function CustomerHomeTab() {
  const router = useRouter();
  return (
    <HomeScreen
      onOpenExplore={() => router.push('/(customer)/(tabs)/explore')}
      onOpenBranch={(branch) => router.push(`/(customer)/branch/${branch.branchId}`)}
      onOpenAppointments={() => router.push('/(customer)/(tabs)/appointments')}
    />
  );
}
