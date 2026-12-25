export interface FavoriteBranchDto {
  branchId: string;
  branchName: string;
  businessId: string;
  businessName: string;
  businessDescription: string | null;
  address: string;
  city: string;
  district: string;
  phoneNumber: string;
  createdAt: string;
  averageRating: number;
  totalReviewCount: number;
}

export interface NotificationItemDto {
  id: string;
  userId: string;
  type: number;
  typeName: string;
  title: string;
  message: string;
  isRead: boolean;
  readAt: string | null;
  relatedEntityId: string | null;
  createdDate: string;
}

export interface UnreadCountDto {
  unreadCount: number;
}

export interface CustomerProfileDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  totalAppointments: number;
  completedAppointments: number;
  activePenalties: number;
  isRestricted: boolean;
}

export interface UpdateProfileRequestDto {
  firstName: string;
  lastName: string;
  phoneNumber: string;
}

export interface ChangePasswordRequestDto {
  currentPassword: string;
  newPassword: string;
}

export interface CancelAppointmentRequestDto {
  appointmentId: string;
  reason: string;
}

export interface CreateReviewRequestDto {
  appointmentId: string;
  rating: number;
  comment?: string | null;
}
