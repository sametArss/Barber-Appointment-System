import React from 'react';
import { useRouter } from 'expo-router';
import { ForgotPasswordScreen } from '@/presentation/features/auth/screens/ForgotPasswordScreen';

export default function ForgotPasswordRoute() {
  const router = useRouter();
  return <ForgotPasswordScreen onBackToLogin={() => router.replace('/(auth)/login')} />;
}
