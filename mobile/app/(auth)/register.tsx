import React from 'react';
import { useRouter } from 'expo-router';
import { RegisterScreen } from '@/presentation/features/auth/screens/RegisterScreen';

export default function RegisterRoute() {
  const router = useRouter();
  return (
    <RegisterScreen
      onSuccess={() => router.replace('/')}
      onNavigateLogin={() => router.replace('/(auth)/login')}
    />
  );
}
