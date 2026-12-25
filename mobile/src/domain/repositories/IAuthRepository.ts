import type { AuthSessionEntity } from '@/domain/entities/user';

export interface LoginParams {
  email: string;
  password: string;
}

export interface RegisterParams {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface ResetPasswordParams {
  email: string;
  resetCode: string;
  newPassword: string;
}

export interface IAuthRepository {
  login(params: LoginParams): Promise<AuthSessionEntity>;
  register(params: RegisterParams): Promise<AuthSessionEntity>;
  logout(refreshToken?: string | null): Promise<void>;
  forgotPassword(email: string): Promise<string>;
  resetPassword(params: ResetPasswordParams): Promise<string>;
}
