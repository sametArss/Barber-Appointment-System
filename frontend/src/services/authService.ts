import apiClient from '@/lib/axios';
import type { DataResult, Result } from '@/types/api';
import type { LoginRequest, LoginResponse, RegisterRequest } from '@/types/auth';

export const authService = {
  async login(payload: LoginRequest): Promise<DataResult<LoginResponse>> {
    const { data } = await apiClient.post<DataResult<LoginResponse>>('/api/auth/login', payload);
    return data;
  },

  async register(payload: RegisterRequest): Promise<DataResult<LoginResponse>> {
    const { data } = await apiClient.post<DataResult<LoginResponse>>('/api/auth/register', payload);
    return data;
  },

  async googleLogin(idToken: string): Promise<DataResult<LoginResponse>> {
    const { data } = await apiClient.post<DataResult<LoginResponse>>('/api/auth/google', {
      idToken,
    });
    return data;
  },

  async logout(refreshToken?: string | null): Promise<Result> {
    const { data } = await apiClient.post<Result>('/api/auth/logout', {
      refreshToken: refreshToken ?? undefined,
    });
    return data;
  },

  async forgotPassword(email: string): Promise<Result> {
    const { data } = await apiClient.post<Result>('/api/auth/forgot-password', { email });
    return data;
  },

  async resetPassword(payload: {
    email: string;
    resetCode: string;
    newPassword: string;
  }): Promise<Result> {
    const { data } = await apiClient.post<Result>('/api/auth/reset-password', payload);
    return data;
  },
};
