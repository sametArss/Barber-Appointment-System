import { createApiClient } from '@/core/network/apiClient';
import { mapAuthDtoToSession } from '@/data/mappers/auth.mapper';
import { useAuthStore } from '@/presentation/store/useAuthStore';

export const httpClient = createApiClient({
  getAccessToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  onTokensRefreshed: (dto) => {
    useAuthStore.getState().setSession(mapAuthDtoToSession(dto));
  },
  onAuthFailed: () => {
    useAuthStore.getState().clearSession();
  },
});
