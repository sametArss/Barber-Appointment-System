import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BookingWizardScreen } from '@/presentation/features/booking/screens/BookingWizardScreen';

export default function BookingWizardRoute() {
  const { branchId } = useLocalSearchParams<{ branchId: string }>();
  const router = useRouter();

  return (
    <BookingWizardScreen
      branchId={branchId ?? ''}
      onBack={() => router.back()}
      onCompleteNavigateAppointments={() => router.replace('/(customer)/(tabs)/appointments')}
    />
  );
}
