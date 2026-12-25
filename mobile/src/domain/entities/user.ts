export type Role =
  | 'SystemAdmin'
  | 'BusinessOwner'
  | 'BusinessManager'
  | 'Employee'
  | 'Customer';

export interface UserEntity {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  roles: Role[];
  businessId: string | null;
}

export interface AuthSessionEntity {
  user: UserEntity;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
}

export type PortalTarget = 'customer' | 'partner' | 'superadmin_web_only';
