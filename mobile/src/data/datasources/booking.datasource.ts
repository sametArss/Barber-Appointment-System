import { httpClient } from '@/core/network/httpClient';
import type {
  AppointmentResponseDto,
  AvailableSlotDto,
  AvailableSlotsQueryDto,
  BranchServiceResponseDto,
  BusinessMediaItemDto,
  CreateAppointmentRequestDto,
  DataResultDto,
  FavoriteToggleResponseDto,
  ReviewResponseDto,
  StaffResponseDto,
} from '@/types';

export const bookingDatasource = {
  async getBranchServices(branchId: string): Promise<DataResultDto<BranchServiceResponseDto[]>> {
    const { data } = await httpClient.get<DataResultDto<BranchServiceResponseDto[]>>(
      `/api/services/branch/${branchId}`,
    );
    return data;
  },

  async getBranchStaff(branchId: string): Promise<DataResultDto<StaffResponseDto[]>> {
    const { data } = await httpClient.get<DataResultDto<StaffResponseDto[]>>(
      `/api/staff/branch/${branchId}`,
    );
    return data;
  },

  async getBranchReviews(branchId: string): Promise<DataResultDto<ReviewResponseDto[]>> {
    const { data } = await httpClient.get<DataResultDto<ReviewResponseDto[]>>(
      `/api/reviews/branch/${branchId}`,
    );
    return data;
  },

  async getBranchGallery(branchId: string): Promise<DataResultDto<BusinessMediaItemDto[]>> {
    const { data } = await httpClient.get<DataResultDto<BusinessMediaItemDto[]>>(
      `/api/media/branch/${branchId}`,
    );
    return data;
  },

  async getAvailableSlots(query: AvailableSlotsQueryDto): Promise<DataResultDto<AvailableSlotDto[]>> {
    const { data } = await httpClient.get<DataResultDto<AvailableSlotDto[]>>(
      '/api/appointments/available-slots',
      { params: query },
    );
    return data;
  },

  async createAppointment(
    payload: CreateAppointmentRequestDto,
  ): Promise<DataResultDto<AppointmentResponseDto>> {
    const { data } = await httpClient.post<DataResultDto<AppointmentResponseDto>>(
      '/api/appointments',
      payload,
    );
    return data;
  },

  async getMyAppointments(): Promise<DataResultDto<AppointmentResponseDto[]>> {
    const { data } = await httpClient.get<DataResultDto<AppointmentResponseDto[]>>(
      '/api/appointments/my-appointments',
    );
    return data;
  },

  async getMyFavoriteBranchIds(): Promise<DataResultDto<string[]>> {
    const { data } = await httpClient.get<DataResultDto<string[]>>('/api/favorites/ids');
    return data;
  },

  async toggleFavorite(branchId: string): Promise<DataResultDto<FavoriteToggleResponseDto>> {
    const { data } = await httpClient.post<DataResultDto<FavoriteToggleResponseDto>>(
      `/api/favorites/toggle/${branchId}`,
    );
    return data;
  },
};
