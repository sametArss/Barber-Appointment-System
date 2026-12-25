import React from 'react';
import { Redirect } from 'expo-router';
import { resolvePortalByRoles } from '@/domain/usecases/resolvePortal';
import { useAuthStore } from '@/presentation/store/useAuthStore';

export default function IndexGate() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const preferredPortal = useAuthStore((s) => s.preferredPortal);

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const portal = resolvePortalByRoles(user.roles, preferredPortal);

  if (portal === 'superadmin_web_only') {
    return <Redirect href="/superadmin-notice" />;
  }

  if (portal === 'partner') {
    return <Redirect href="/(partner)/(tabs)" />;
  }

  return <Redirect href="/(customer)/(tabs)" />;
}
