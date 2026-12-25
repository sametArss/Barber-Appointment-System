import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { secureStorage } from '@/core/storage/secureStorage';
import type { AuthSessionEntity, Role, UserEntity } from '@/domain/entities/user';
import { hasAnyRole } from '@/domain/usecases/resolvePortal';

interface AuthState {
  user: UserEntity | null;
  accessToken: string | null;
  refreshToken: string | null;
  accessTokenExpiresAt: string | null;
  refreshTokenExpiresAt: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  preferredPortal: 'customer' | 'partner' | undefined;
  setSession: (session: AuthSessionEntity) => void;
  updateUserProfile: (patch: Partial<Pick<UserEntity, 'fullName' | 'phoneNumber'>>) => void;
  setPreferredPortal: (portal: 'customer' | 'partner' | undefined) => void;
  clearSession: () => void;
  setHydrated: (hydrated: boolean) => void;
  hasRole: (role: Role | readonly Role[]) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      accessTokenExpiresAt: null,
      refreshTokenExpiresAt: null,
      isAuthenticated: false,
      isHydrated: false,
      preferredPortal: undefined,

      setSession: (session) =>
        set({
          user: session.user,
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          accessTokenExpiresAt: session.accessTokenExpiresAt,
          refreshTokenExpiresAt: session.refreshTokenExpiresAt,
          isAuthenticated: true,
        }),

      updateUserProfile: (patch) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...patch } : null,
        })),

      setPreferredPortal: (preferredPortal) => set({ preferredPortal }),

      clearSession: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          accessTokenExpiresAt: null,
          refreshTokenExpiresAt: null,
          isAuthenticated: false,
          preferredPortal: undefined,
        }),

      setHydrated: (isHydrated) => set({ isHydrated }),

      hasRole: (role) => {
        const roles = get().user?.roles ?? [];
        return hasAnyRole(roles, role);
      },
    }),
    {
      name: 'makasstudio-mobile-auth',
      storage: createJSONStorage(() => secureStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        accessTokenExpiresAt: state.accessTokenExpiresAt,
        refreshTokenExpiresAt: state.refreshTokenExpiresAt,
        isAuthenticated: state.isAuthenticated,
        preferredPortal: state.preferredPortal,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
