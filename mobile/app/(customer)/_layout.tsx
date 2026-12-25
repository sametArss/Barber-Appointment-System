import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export default function CustomerLayout() {
  const { colors } = useAppTheme();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bgCanvas },
      }}
    />
  );
}
