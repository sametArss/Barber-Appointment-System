import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BranchDetailScreen } from '@/presentation/features/branch/screens/BranchDetailScreen';
import { useBookingDraftStore } from '@/presentation/store/useBookingDraftStore';

export default function BranchDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const initBooking = useBookingDraftStore((s) => s.initBooking);

  return (
    <BranchDetailScreen
      branchId={id ?? ''}
      onBack={() => router.back()}
      onStartBooking={(branchId, branchName, preselectedService) => {
        initBooking(branchId, branchName, preselectedService ?? null);
        router.push(`/(customer)/book/${branchId}`);
      }}
    />
  );
}
