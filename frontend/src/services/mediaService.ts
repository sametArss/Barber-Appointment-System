import apiClient from '@/lib/axios';
import type { DataResult, Result } from '@/types/api';

export interface BusinessMediaItem {
  id: string;
  businessId: string;
  branchId: string | null;
  url: string;
  isCover: boolean;
  isShared: boolean;
  displayOrder: number;
  sizeBytes: number;
  createdAt: string;
}

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:5000')
).replace(/\/$/, '');

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function buildSafeWhatsAppUrl(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}`;
}

export const mediaService = {
  async getPublicBranchGallery(branchId: string): Promise<DataResult<BusinessMediaItem[]>> {
    const { data } = await apiClient.get<DataResult<BusinessMediaItem[]>>(
      `/api/media/branch/${branchId}`,
    );
    return data;
  },

  async getMyBusinessMedia(params?: {
    branchId?: string;
    sharedOnly?: boolean;
  }): Promise<DataResult<BusinessMediaItem[]>> {
    const { data } = await apiClient.get<DataResult<BusinessMediaItem[]>>('/api/media/business/me', {
      params,
    });
    return data;
  },

  async uploadPhoto(
    file: File,
    options?: { branchId?: string; isCover?: boolean },
  ): Promise<DataResult<BusinessMediaItem>> {
    const formData = new FormData();
    formData.append('file', file);
    if (options?.branchId) {
      formData.append('branchId', options.branchId);
    }
    if (options?.isCover) {
      formData.append('isCover', 'true');
    }

    const { data } = await apiClient.post<DataResult<BusinessMediaItem>>(
      '/api/media/upload',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return data;
  },

  async setCover(mediaId: string): Promise<Result> {
    const { data } = await apiClient.patch<Result>(`/api/media/${mediaId}/cover`);
    return data;
  },

  async deletePhoto(mediaId: string): Promise<Result> {
    const { data } = await apiClient.delete<Result>(`/api/media/${mediaId}`);
    return data;
  },
};
