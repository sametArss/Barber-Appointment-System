import { httpClient } from '@/core/network/httpClient';
import type {
  AuthResponseDto,
  DataResultDto,
  ForgotPasswordRequestDto,
  LoginRequestDto,
  LogoutRequestDto,
  RegisterRequestDto,
  ResetPasswordRequestDto,
  ResultDto,
} from '@/types';

export const authDatasource = {
  async login(payload: LoginRequestDto): Promise<DataResultDto<AuthResponseDto>> {
    const { data } = await httpClient.post<DataResultDto<AuthResponseDto>>(
      '/api/auth/login',
      payload,
    );
    return data;
  },

  async register(payload: RegisterRequestDto): Promise<DataResultDto<AuthResponseDto>> {
    const { data } = await httpClient.post<DataResultDto<AuthResponseDto>>(
      '/api/auth/register',
      payload,
    );
    return data;
  },

  async logout(payload: LogoutRequestDto): Promise<ResultDto> {
    const { data } = await httpClient.post<ResultDto>('/api/auth/logout', payload);
    return data;
  },

  async forgotPassword(payload: ForgotPasswordRequestDto): Promise<ResultDto> {
    const { data } = await httpClient.post<ResultDto>('/api/auth/forgot-password', payload);
    return data;
  },

  async resetPassword(payload: ResetPasswordRequestDto): Promise<ResultDto> {
    const { data } = await httpClient.post<ResultDto>('/api/auth/reset-password', payload);
    return data;
  },
};
