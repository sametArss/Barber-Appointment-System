import { httpClient } from '@/core/network/httpClient';
import type {
  AppointmentResponseDto,
  BusinessMediaItemDto,
  DataResultDto,
  EmployeeWorkplaceDto,
  PartnerBranchDto,
  ResultDto,
  UpdateAppointmentStatusRequestDto,
  UploadMediaFileInput,
} from '@/types';

export const partnerDatasource = {
  async getMyBranches(): Promise<DataResultDto<PartnerBranchDto[]>> {
    const { data } = await httpClient.get<DataResultDto<PartnerBranchDto[]>>(
      '/api/businesses/me/branches',
    );
    return data;
  },

  async getMyWorkplaces(): Promise<DataResultDto<EmployeeWorkplaceDto[]>> {
    const { data } = await httpClient.get<DataResultDto<EmployeeWorkplaceDto[]>>(
      '/api/staff/me/workplaces',
    );
    return data;
  },

  async getBranchAppointments(
    branchId: string,
    date: string,
  ): Promise<DataResultDto<AppointmentResponseDto[]>> {
    const { data } = await httpClient.get<DataResultDto<AppointmentResponseDto[]>>(
      `/api/appointments/branch/${branchId}`,
      { params: { date } },
    );
    return data;
  },

  async getMyWorkAppointments(): Promise<DataResultDto<AppointmentResponseDto[]>> {
    const { data } = await httpClient.get<DataResultDto<AppointmentResponseDto[]>>(
      '/api/appointments/my-work-appointments',
    );
    return data;
  },

  async updateManagerAppointmentStatus(
    payload: UpdateAppointmentStatusRequestDto,
  ): Promise<ResultDto> {
    const { data } = await httpClient.patch<ResultDto>('/api/appointments/status', payload);
    return data;
  },

  async updateWorkAppointmentStatus(
    payload: UpdateAppointmentStatusRequestDto,
  ): Promise<ResultDto> {
    const { data } = await httpClient.patch<ResultDto>('/api/appointments/my-work-status', payload);
    return data;
  },

  async getBusinessMedia(branchId?: string): Promise<DataResultDto<BusinessMediaItemDto[]>> {
    const { data } = await httpClient.get<DataResultDto<BusinessMediaItemDto[]>>(
      '/api/media/business/me',
      { params: branchId ? { branchId } : undefined },
    );
    return data;
  },

  async uploadBranchPhoto(
    input: UploadMediaFileInput,
  ): Promise<DataResultDto<BusinessMediaItemDto>> {
    const formData = new FormData();
    formData.append('file', {
      uri: input.uri,
      name: input.name,
      type: input.type,
    } as unknown as Blob);
    if (input.branchId) {
      formData.append('branchId', input.branchId);
    }
    if (input.isCover) {
      formData.append('isCover', 'true');
    }

    const { data } = await httpClient.post<DataResultDto<BusinessMediaItemDto>>(
      '/api/media/upload',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  },

  async setCoverPhoto(mediaId: string): Promise<ResultDto> {
    const { data } = await httpClient.patch<ResultDto>(`/api/media/${mediaId}/cover`);
    return data;
  },

  async deletePhoto(mediaId: string): Promise<ResultDto> {
    const { data } = await httpClient.delete<ResultDto>(`/api/media/${mediaId}`);
    return data;
  },
};
