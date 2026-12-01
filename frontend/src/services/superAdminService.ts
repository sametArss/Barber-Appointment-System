import apiClient from '@/lib/axios';
import type { DataResult, Result } from '@/types/api';
import type {
  LiveLogsResponse,
  LogFileContentResponse,
  LogFileInfo,
  PlatformOverview,
  SaveSubscriptionPlanRequest,
  SuperAdminBusinessDetail,
  SuperAdminBusinessItem,
  SuperAdminPlanItem,
  SuperAdminUserItem,
} from '@/types/superAdmin';

export const superAdminService = {
  async getOverview(year?: number): Promise<DataResult<PlatformOverview>> {
    const { data } = await apiClient.get<DataResult<PlatformOverview>>('/api/superadmin/overview', {
      params: year ? { year } : undefined,
    });
    return data;
  },

  async getBusinesses(params?: {
    search?: string;
    isActive?: boolean;
    skip?: number;
    take?: number;
  }): Promise<DataResult<SuperAdminBusinessItem[]>> {
    const { data } = await apiClient.get<DataResult<SuperAdminBusinessItem[]>>(
      '/api/superadmin/businesses',
      { params },
    );
    return data;
  },

  async getBusinessDetail(
    businessId: string,
    year?: number,
  ): Promise<DataResult<SuperAdminBusinessDetail>> {
    const { data } = await apiClient.get<DataResult<SuperAdminBusinessDetail>>(
      `/api/superadmin/businesses/${businessId}`,
      { params: year ? { year } : undefined },
    );
    return data;
  },

  async toggleBusinessStatus(businessId: string): Promise<Result> {
    const { data } = await apiClient.patch<Result>(
      `/api/superadmin/businesses/${businessId}/toggle-status`,
    );
    return data;
  },

  async getUsers(params?: {
    search?: string;
    role?: string;
    skip?: number;
    take?: number;
  }): Promise<DataResult<SuperAdminUserItem[]>> {
    const { data } = await apiClient.get<DataResult<SuperAdminUserItem[]>>(
      '/api/superadmin/users',
      { params },
    );
    return data;
  },

  async toggleUserStatus(userId: string): Promise<Result> {
    const { data } = await apiClient.patch<Result>(
      `/api/superadmin/users/${userId}/toggle-status`,
    );
    return data;
  },

  async unlockUser(userId: string): Promise<Result> {
    const { data } = await apiClient.post<Result>(`/api/superadmin/users/${userId}/unlock`);
    return data;
  },

  async getPlans(): Promise<DataResult<SuperAdminPlanItem[]>> {
    const { data } = await apiClient.get<DataResult<SuperAdminPlanItem[]>>('/api/superadmin/plans');
    return data;
  },

  async createPlan(payload: SaveSubscriptionPlanRequest): Promise<DataResult<SuperAdminPlanItem>> {
    const { data } = await apiClient.post<DataResult<SuperAdminPlanItem>>(
      '/api/superadmin/plans',
      payload,
    );
    return data;
  },

  async updatePlan(
    planId: string,
    payload: SaveSubscriptionPlanRequest,
  ): Promise<DataResult<SuperAdminPlanItem>> {
    const { data } = await apiClient.put<DataResult<SuperAdminPlanItem>>(
      `/api/superadmin/plans/${planId}`,
      payload,
    );
    return data;
  },

  async getLiveLogs(params?: {
    sinceId?: number;
    limit?: number;
    level?: string;
    search?: string;
  }): Promise<DataResult<LiveLogsResponse>> {
    const { data } = await apiClient.get<DataResult<LiveLogsResponse>>('/api/superadmin/logs/live', {
      params,
    });
    return data;
  },

  async getLogFiles(): Promise<DataResult<LogFileInfo[]>> {
    const { data } = await apiClient.get<DataResult<LogFileInfo[]>>('/api/superadmin/logs/files');
    return data;
  },

  async readLogFile(
    fileName: string,
    params?: { limit?: number; level?: string; search?: string },
  ): Promise<DataResult<LogFileContentResponse>> {
    const { data } = await apiClient.get<DataResult<LogFileContentResponse>>(
      `/api/superadmin/logs/files/${encodeURIComponent(fileName)}`,
      { params },
    );
    return data;
  },

  async downloadLogFile(fileName: string): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(
      `/api/superadmin/logs/files/${encodeURIComponent(fileName)}/download`,
      { responseType: 'blob' },
    );
    return data;
  },
};
