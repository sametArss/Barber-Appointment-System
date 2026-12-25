import { httpClient } from '@/core/network/httpClient';
import type {
  AppointmentResponseDto,
  CancelAppointmentRequestDto,
  ChangePasswordRequestDto,
  CreateReviewRequestDto,
  CustomerProfileDto,
  DataResultDto,
  FavoriteBranchDto,
  NotificationItemDto,
  ResultDto,
  ReviewResponseDto,
  UnreadCountDto,
  UpdateProfileRequestDto,
} from '@/types';

export const customerDatasource = {
  async getMyAppointments(): Promise<DataResultDto<AppointmentResponseDto[]>> {
    const { data } = await httpClient.get<DataResultDto<AppointmentResponseDto[]>>(
      '/api/appointments/my-appointments',
    );
    return data;
  },

  async cancelAppointment(payload: CancelAppointmentRequestDto): Promise<ResultDto> {
    const { data } = await httpClient.post<ResultDto>('/api/appointments/cancel', payload);
    return data;
  },

  async createReview(payload: CreateReviewRequestDto): Promise<DataResultDto<ReviewResponseDto>> {
    const { data } = await httpClient.post<DataResultDto<ReviewResponseDto>>(
      '/api/reviews',
      payload,
    );
    return data;
  },

  async getMyFavorites(): Promise<DataResultDto<FavoriteBranchDto[]>> {
    const { data } = await httpClient.get<DataResultDto<FavoriteBranchDto[]>>('/api/favorites');
    return data;
  },

  async removeFavorite(branchId: string): Promise<ResultDto> {
    const { data } = await httpClient.delete<ResultDto>(`/api/favorites/${branchId}`);
    return data;
  },

  async getNotifications(unreadOnly = false): Promise<DataResultDto<NotificationItemDto[]>> {
    const { data } = await httpClient.get<DataResultDto<NotificationItemDto[]>>(
      '/api/notifications',
      { params: { unreadOnly, skip: 0, take: 40 } },
    );
    return data;
  },

  async getUnreadCount(): Promise<DataResultDto<UnreadCountDto>> {
    const { data } = await httpClient.get<DataResultDto<UnreadCountDto>>(
      '/api/notifications/unread-count',
    );
    return data;
  },

  async markNotificationRead(id: string): Promise<ResultDto> {
    const { data } = await httpClient.patch<ResultDto>(`/api/notifications/${id}/read`);
    return data;
  },

  async markAllNotificationsRead(): Promise<ResultDto> {
    const { data } = await httpClient.patch<ResultDto>('/api/notifications/read-all');
    return data;
  },

  async getMyProfile(): Promise<DataResultDto<CustomerProfileDto>> {
    const { data } = await httpClient.get<DataResultDto<CustomerProfileDto>>('/api/customers/me');
    return data;
  },

  async updateMyProfile(payload: UpdateProfileRequestDto): Promise<ResultDto> {
    const { data } = await httpClient.put<ResultDto>('/api/customers/me', payload);
    return data;
  },

  async changePassword(payload: ChangePasswordRequestDto): Promise<ResultDto> {
    const { data } = await httpClient.post<ResultDto>('/api/customers/change-password', payload);
    return data;
  },
};
