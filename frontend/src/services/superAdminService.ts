import apiClient from '@/lib/axios';
import type { DataResult, Result } from '@/types/api';
import type {
  PlatformOverview,
  SaveSubscriptionPlanRequest,
  SuperAdminBusinessItem,
  SuperAdminPlanItem,
  SuperAdminUserItem,
} from '@/types/superAdmin';

export const superAdminService = {
  async getOverview(): Promise<DataResult<PlatformOverview>> {
    const { data } = await apiClient.get<DataResult<PlatformOverview>>('/api/superadmin/overview');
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
};
