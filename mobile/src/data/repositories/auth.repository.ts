import { AppError, normalizeError } from '@/core/error/AppError';
import { authDatasource } from '@/data/datasources/auth.datasource';
import { mapAuthDtoToSession } from '@/data/mappers/auth.mapper';
import type { AuthSessionEntity } from '@/domain/entities/user';
import type {
  IAuthRepository,
  LoginParams,
  RegisterParams,
  ResetPasswordParams,
} from '@/domain/repositories/IAuthRepository';
import { normalizePhoneInput } from '@/domain/usecases/authValidation';

export class AuthRepository implements IAuthRepository {
  async login(params: LoginParams): Promise<AuthSessionEntity> {
    try {
      const response = await authDatasource.login({
        email: params.email.trim(),
        password: params.password,
      });

      if (!response.success || !response.data) {
        throw new AppError({
          message: response.message || 'Giriş yapılamadı.',
          statusCode: response.statusCode,
          validationErrors: response.errors ?? [],
        });
      }

      return mapAuthDtoToSession(response.data);
    } catch (error) {
      throw normalizeError(error, 'Giriş yapılırken bir hata oluştu.');
    }
  }

  async register(params: RegisterParams): Promise<AuthSessionEntity> {
    try {
      const response = await authDatasource.register({
        firstName: params.firstName.trim(),
        lastName: params.lastName.trim(),
        email: params.email.trim(),
        phoneNumber: normalizePhoneInput(params.phoneNumber),
        password: params.password,
      });

      if (!response.success || !response.data) {
        throw new AppError({
          message: response.message || 'Kayıt işlemi başarısız oldu.',
          statusCode: response.statusCode,
          validationErrors: response.errors ?? [],
        });
      }

      return mapAuthDtoToSession(response.data);
    } catch (error) {
      throw normalizeError(error, 'Kayıt olurken bir hata oluştu.');
    }
  }

  async logout(refreshToken?: string | null): Promise<void> {
    try {
      await authDatasource.logout({ refreshToken: refreshToken ?? undefined });
    } catch {
      // Sunucuya ulaşılamasa bile yerel oturum güvenle temizlenir
    }
  }

  async forgotPassword(email: string): Promise<string> {
    try {
      const response = await authDatasource.forgotPassword({ email: email.trim() });
      if (!response.success) {
        throw new AppError({
          message: response.message || 'Sıfırlama kodu gönderilemedi.',
          statusCode: response.statusCode,
          validationErrors: response.errors ?? [],
        });
      }
      return response.message || 'Doğrulama kodu e-posta adresinize gönderildi.';
    } catch (error) {
      throw normalizeError(error, 'Şifre sıfırlama isteği başarısız oldu.');
    }
  }

  async resetPassword(params: ResetPasswordParams): Promise<string> {
    try {
      const response = await authDatasource.resetPassword({
        email: params.email.trim(),
        resetCode: params.resetCode.trim(),
        newPassword: params.newPassword,
      });

      if (!response.success) {
        throw new AppError({
          message: response.message || 'Şifre güncellenemedi.',
          statusCode: response.statusCode,
          validationErrors: response.errors ?? [],
        });
      }
      return response.message || 'Şifreniz başarıyla güncellendi.';
    } catch (error) {
      throw normalizeError(error, 'Şifre sıfırlama başarısız oldu.');
    }
  }
}

export const authRepository: IAuthRepository = new AuthRepository();
