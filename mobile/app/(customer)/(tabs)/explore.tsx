import React from 'react';
import { useRouter } from 'expo-router';
import { ExploreScreen } from '@/presentation/features/explore/screens/ExploreScreen';

export default function CustomerExploreTab() {
  const router = useRouter();
  return (
    <ExploreScreen
      onOpenBranch={(branch) => router.push(`/(customer)/branch/${branch.branchId}`)}
    />
  );
}
