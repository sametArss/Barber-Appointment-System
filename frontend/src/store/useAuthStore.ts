import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { LoginResponse, Role, User } from '@/types/auth';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  accessTokenExpiresAt: string | null;
  refreshTokenExpiresAt: string | null;
  isAuthenticated: boolean;
  setAuth: (auth: LoginResponse) => void;
  updateTokens: (auth: LoginResponse) => void;
  updateFullName: (fullName: string) => void;
  updatePhoneNumber: (phoneNumber: string) => void;
  logout: () => void;
  hasRole: (role: Role | Role[]) => boolean;
}

const mapAuthToUser = (auth: LoginResponse): User => ({
  id: auth.userId,
  fullName: auth.fullName,
  email: auth.email,
  phoneNumber: auth.phoneNumber ?? null,
  roles: auth.roles,
  businessId: auth.businessId,
});

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      accessTokenExpiresAt: null,
      refreshTokenExpiresAt: null,
      isAuthenticated: false,

      setAuth: (auth) =>
        set({
          user: mapAuthToUser(auth),
          accessToken: auth.accessToken,
          refreshToken: auth.refreshToken,
          accessTokenExpiresAt: auth.accessTokenExpiresAt,
          refreshTokenExpiresAt: auth.refreshTokenExpiresAt,
          isAuthenticated: true,
        }),

      updateTokens: (auth) =>
        set({
          user: mapAuthToUser(auth),
          accessToken: auth.accessToken,
          refreshToken: auth.refreshToken,
          accessTokenExpiresAt: auth.accessTokenExpiresAt,
          refreshTokenExpiresAt: auth.refreshTokenExpiresAt,
          isAuthenticated: true,
        }),

      updateFullName: (fullName) => set((state) => ({ user: state.user ? { ...state.user, fullName } : null })),
      updatePhoneNumber: (phoneNumber) => set((state) => ({ user: state.user ? { ...state.user, phoneNumber } : null })),

      logout: () => {
        const { accessToken, refreshToken } = get();
        if (accessToken && typeof fetch !== 'undefined') {
          const base = (
            import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:5000')
          ).replace(/\/$/, '');
          void fetch(`${base}/api/auth/logout`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ refreshToken: refreshToken ?? undefined }),
            keepalive: true,
          }).catch(() => {
            // Çıkış isteği başarısız olsa bile yerel oturum temizlenir
          });
        }

        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          accessTokenExpiresAt: null,
          refreshTokenExpiresAt: null,
          isAuthenticated: false,
        });
      },

      hasRole: (role) => {
        const userRoles = get().user?.roles ?? [];
        if (Array.isArray(role)) {
          return role.some((r) => userRoles.includes(r));
        }
        return userRoles.includes(role);
      },
    }),
    {
      name: 'barberbooking-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        accessTokenExpiresAt: state.accessTokenExpiresAt,
        refreshTokenExpiresAt: state.refreshTokenExpiresAt,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);

// Cross-tab oturum/token senkronizasyonu (bir sekmede çıkış/yenileme olunca diğer sekmeler anında güncellenir)
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'barberbooking-auth' || event.key === null) {
      void useAuthStore.persist.rehydrate();
    }
  });
}

