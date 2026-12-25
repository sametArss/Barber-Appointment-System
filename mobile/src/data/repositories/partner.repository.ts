import { AppError, normalizeError } from '@/core/error/AppError';
import { partnerDatasource } from '@/data/datasources/partner.datasource';
import type { AppointmentItem, BranchPhoto } from '@/domain/entities/booking';
import type { IPartnerRepository } from '@/domain/repositories/IPartnerRepository';
import type {
  EmployeeWorkplaceDto,
  PartnerBranchDto,
  UpdateAppointmentStatusRequestDto,
  UploadMediaFileInput,
} from '@/types';

export class PartnerRepository implements IPartnerRepository {
  async getMyBranches(): Promise<PartnerBranchDto[]> {
    try {
      const res = await partnerDatasource.getMyBranches();
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'Şubeler yüklenemedi.');
    }
  }

  async getMyWorkplaces(): Promise<EmployeeWorkplaceDto[]> {
    try {
      const res = await partnerDatasource.getMyWorkplaces();
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'Çalışma yerleri yüklenemedi.');
    }
  }

  async getBranchAppointments(branchId: string, date: string): Promise<AppointmentItem[]> {
    try {
      const res = await partnerDatasource.getBranchAppointments(branchId, date);
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'Şube randevuları alınamadı.');
    }
  }

  async getMyWorkAppointments(): Promise<AppointmentItem[]> {
    try {
      const res = await partnerDatasource.getMyWorkAppointments();
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'İş randevularınız alınamadı.');
    }
  }

  async updateAppointmentStatus(
    payload: UpdateAppointmentStatusRequestDto,
    isManager: boolean,
  ): Promise<void> {
    try {
      const res = isManager
        ? await partnerDatasource.updateManagerAppointmentStatus(payload)
        : await partnerDatasource.updateWorkAppointmentStatus(payload);
      if (!res.success) {
        throw new AppError({
          message: res.message || 'Randevu durumu güncellenemedi.',
          statusCode: res.statusCode,
        });
      }
    } catch (error) {
      throw normalizeError(error, 'Randevu durumu güncellenirken hata oluştu.');
    }
  }

  async getBusinessMedia(branchId?: string): Promise<BranchPhoto[]> {
    try {
      const res = await partnerDatasource.getBusinessMedia(branchId);
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'Fotoğraflar yüklenemedi.');
    }
  }

  async uploadBranchPhoto(input: UploadMediaFileInput): Promise<BranchPhoto> {
    try {
      const res = await partnerDatasource.uploadBranchPhoto(input);
      if (!res.success || !res.data) {
        throw new AppError({
          message: res.message || 'Fotoğraf yüklenemedi.',
          statusCode: res.statusCode,
        });
      }
      return res.data;
    } catch (error) {
      throw normalizeError(error, 'Fotoğraf yüklenirken hata oluştu.');
    }
  }

  async setCoverPhoto(mediaId: string): Promise<void> {
    try {
      const res = await partnerDatasource.setCoverPhoto(mediaId);
      if (!res.success) {
        throw new AppError({
          message: res.message || 'Kapak fotoğrafı ayarlanamadı.',
          statusCode: res.statusCode,
        });
      }
    } catch (error) {
      throw normalizeError(error, 'Kapak fotoğrafı güncellenemedi.');
    }
  }

  async deletePhoto(mediaId: string): Promise<void> {
    try {
      const res = await partnerDatasource.deletePhoto(mediaId);
      if (!res.success) {
        throw new AppError({
          message: res.message || 'Fotoğraf silinemedi.',
          statusCode: res.statusCode,
        });
      }
    } catch (error) {
      throw normalizeError(error, 'Fotoğraf silinemedi.');
    }
  }
}

export const partnerRepository: IPartnerRepository = new PartnerRepository();
