import React from 'react';
import { useRouter } from 'expo-router';
import { LoginScreen } from '@/presentation/features/auth/screens/LoginScreen';

export default function LoginRoute() {
  const router = useRouter();
  return (
    <LoginScreen
      onSuccess={() => router.replace('/')}
      onNavigateRegister={() => router.push('/(auth)/register')}
      onNavigateForgotPassword={() => router.push('/(auth)/forgot-password')}
    />
  );
}
