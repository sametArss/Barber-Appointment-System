import type { AppointmentItem } from '@/domain/entities/booking';
import type {
  CancelAppointmentRequestDto,
  ChangePasswordRequestDto,
  CreateReviewRequestDto,
  CustomerProfileDto,
  FavoriteBranchDto,
  NotificationItemDto,
  ReviewResponseDto,
  UpdateProfileRequestDto,
} from '@/types';

export interface ICustomerRepository {
  getMyAppointments(): Promise<AppointmentItem[]>;
  cancelAppointment(payload: CancelAppointmentRequestDto): Promise<void>;
  createReview(payload: CreateReviewRequestDto): Promise<ReviewResponseDto>;
  getMyFavorites(): Promise<FavoriteBranchDto[]>;
  removeFavorite(branchId: string): Promise<void>;
  getNotifications(unreadOnly?: boolean): Promise<NotificationItemDto[]>;
  getUnreadCount(): Promise<number>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;
  getMyProfile(): Promise<CustomerProfileDto>;
  updateMyProfile(payload: UpdateProfileRequestDto): Promise<void>;
  changePassword(payload: ChangePasswordRequestDto): Promise<void>;
}
