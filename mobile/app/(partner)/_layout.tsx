import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { isPartnerUser } from '@/domain/usecases/resolvePortal';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export default function PartnerLayout() {
  const { colors } = useAppTheme();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const roles = useAuthStore((s) => s.user?.roles ?? []);

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!isPartnerUser(roles)) {
    return <Redirect href="/(customer)" />;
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
