import type { RefreshAuthResponseDto } from '@/core/network/apiClient';
import type { AuthSessionEntity } from '@/domain/entities/user';

export function mapAuthDtoToSession(dto: RefreshAuthResponseDto): AuthSessionEntity {
  return {
    user: {
      id: dto.userId,
      fullName: dto.fullName,
      email: dto.email,
      phoneNumber: dto.phoneNumber ?? null,
      roles: dto.roles,
      businessId: dto.businessId ?? null,
    },
    accessToken: dto.accessToken,
    refreshToken: dto.refreshToken,
    accessTokenExpiresAt: dto.accessTokenExpiresAt,
    refreshTokenExpiresAt: dto.refreshTokenExpiresAt,
  };
}
