import { AppError, normalizeError } from '@/core/error/AppError';
import { customerDatasource } from '@/data/datasources/customer.datasource';
import type { AppointmentItem } from '@/domain/entities/booking';
import type { ICustomerRepository } from '@/domain/repositories/ICustomerRepository';
import { normalizePhoneInput } from '@/domain/usecases/authValidation';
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

export class CustomerRepository implements ICustomerRepository {
  async getMyAppointments(): Promise<AppointmentItem[]> {
    try {
      const res = await customerDatasource.getMyAppointments();
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'Randevularınız yüklenemedi.');
    }
  }

  async cancelAppointment(payload: CancelAppointmentRequestDto): Promise<void> {
    try {
      const res = await customerDatasource.cancelAppointment(payload);
      if (!res.success) {
        throw new AppError({
          message: res.message || 'Randevu iptal edilemedi.',
          statusCode: res.statusCode,
        });
      }
    } catch (error) {
      throw normalizeError(error, 'Randevu iptal edilirken bir hata oluştu.');
    }
  }

  async createReview(payload: CreateReviewRequestDto): Promise<ReviewResponseDto> {
    try {
      const res = await customerDatasource.createReview(payload);
      if (!res.success || !res.data) {
        throw new AppError({
          message: res.message || 'Değerlendirme kaydedilemedi.',
          statusCode: res.statusCode,
        });
      }
      return res.data;
    } catch (error) {
      throw normalizeError(error, 'Yorum gönderilemedi.');
    }
  }

  async getMyFavorites(): Promise<FavoriteBranchDto[]> {
    try {
      const res = await customerDatasource.getMyFavorites();
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'Favori salonlarınız alınamadı.');
    }
  }

  async removeFavorite(branchId: string): Promise<void> {
    try {
      const res = await customerDatasource.removeFavorite(branchId);
      if (!res.success) {
        throw new AppError({
          message: res.message || 'Favori kaldırılamadı.',
          statusCode: res.statusCode,
        });
      }
    } catch (error) {
      throw normalizeError(error, 'Favori kaldırılamadı.');
    }
  }

  async getNotifications(unreadOnly = false): Promise<NotificationItemDto[]> {
    try {
      const res = await customerDatasource.getNotifications(unreadOnly);
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'Bildirimler alınamadı.');
    }
  }

  async getUnreadCount(): Promise<number> {
    try {
      const res = await customerDatasource.getUnreadCount();
      return res.data?.unreadCount ?? 0;
    } catch {
      return 0;
    }
  }

  async markNotificationRead(id: string): Promise<void> {
    try {
      await customerDatasource.markNotificationRead(id);
    } catch (error) {
      throw normalizeError(error, 'Bildirim okundu olarak işaretlenemedi.');
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    try {
      await customerDatasource.markAllNotificationsRead();
    } catch (error) {
      throw normalizeError(error, 'Bildirimler okundu işaretlenemedi.');
    }
  }

  async getMyProfile(): Promise<CustomerProfileDto> {
    try {
      const res = await customerDatasource.getMyProfile();
      if (!res.success || !res.data) {
        throw new AppError({
          message: res.message || 'Profil bilgileri alınamadı.',
          statusCode: res.statusCode,
        });
      }
      return res.data;
    } catch (error) {
      throw normalizeError(error, 'Profil bilgileri alınamadı.');
    }
  }

  async updateMyProfile(payload: UpdateProfileRequestDto): Promise<void> {
    try {
      const res = await customerDatasource.updateMyProfile({
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        phoneNumber: normalizePhoneInput(payload.phoneNumber),
      });
      if (!res.success) {
        throw new AppError({
          message: res.message || 'Profil güncellenemedi.',
          statusCode: res.statusCode,
        });
      }
    } catch (error) {
      throw normalizeError(error, 'Profil güncellenirken hata oluştu.');
    }
  }

  async changePassword(payload: ChangePasswordRequestDto): Promise<void> {
    try {
      const res = await customerDatasource.changePassword(payload);
      if (!res.success) {
        throw new AppError({
          message: res.message || 'Şifre değiştirilemedi.',
          statusCode: res.statusCode,
        });
      }
    } catch (error) {
      throw normalizeError(error, 'Şifre değiştirilemedi.');
    }
  }
}

export const customerRepository: ICustomerRepository = new CustomerRepository();
