import React from 'react';
import { useRouter } from 'expo-router';
import { FavoritesScreen } from '@/presentation/features/favorites/screens/FavoritesScreen';

export default function CustomerFavoritesTab() {
  const router = useRouter();
  return (
    <FavoritesScreen
      onOpenBranch={(branchId) => router.push(`/(customer)/branch/${branchId}`)}
      onOpenExplore={() => router.push('/(customer)/(tabs)/explore')}
    />
  );
}
