import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authRepository } from '@/data/repositories/auth.repository';
import type {
  IAuthRepository,
  LoginParams,
  RegisterParams,
  ResetPasswordParams,
} from '@/domain/repositories/IAuthRepository';
import { useAuthStore } from '@/presentation/store/useAuthStore';

export function useAuthActions(repo: IAuthRepository = authRepository) {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);

  const loginMutation = useMutation({
    mutationFn: (params: LoginParams) => repo.login(params),
    onSuccess: (session) => {
      setSession(session);
    },
  });

  const registerMutation = useMutation({
    mutationFn: (params: RegisterParams) => repo.register(params),
    onSuccess: (session) => {
      setSession(session);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const refreshToken = useAuthStore.getState().refreshToken;
      await repo.logout(refreshToken);
    },
    onSettled: () => {
      clearSession();
      queryClient.clear();
    },
  });

  const forgotPasswordMutation = useMutation({
    mutationFn: (email: string) => repo.forgotPassword(email),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (params: ResetPasswordParams) => repo.resetPassword(params),
  });

  return {
    loginMutation,
    registerMutation,
    logoutMutation,
    forgotPasswordMutation,
    resetPasswordMutation,
  };
}
