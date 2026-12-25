import { AppError, normalizeError } from '@/core/error/AppError';
import { bookingDatasource } from '@/data/datasources/booking.datasource';
import type {
  AppointmentItem,
  BranchPhoto,
  BranchReview,
  BranchServiceItem,
  StaffMember,
  TimeSlot,
} from '@/domain/entities/booking';
import type { IBookingRepository } from '@/domain/repositories/IBookingRepository';
import type { AvailableSlotsQueryDto, CreateAppointmentRequestDto } from '@/types/booking';

export class BookingRepository implements IBookingRepository {
  async getBranchServices(branchId: string): Promise<BranchServiceItem[]> {
    try {
      const res = await bookingDatasource.getBranchServices(branchId);
      return (res.data ?? []).filter((s) => s.isActive);
    } catch (error) {
      throw normalizeError(error, 'Hizmetler alınamadı.');
    }
  }

  async getBranchStaff(branchId: string): Promise<StaffMember[]> {
    try {
      const res = await bookingDatasource.getBranchStaff(branchId);
      return (res.data ?? []).filter((s) => s.isBookable);
    } catch (error) {
      throw normalizeError(error, 'Personel listesi alınamadı.');
    }
  }

  async getBranchReviews(branchId: string): Promise<BranchReview[]> {
    try {
      const res = await bookingDatasource.getBranchReviews(branchId);
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'Yorumlar alınamadı.');
    }
  }

  async getBranchGallery(branchId: string): Promise<BranchPhoto[]> {
    try {
      const res = await bookingDatasource.getBranchGallery(branchId);
      return res.data ?? [];
    } catch {
      return [];
    }
  }

  async getAvailableSlots(query: AvailableSlotsQueryDto): Promise<TimeSlot[]> {
    try {
      const res = await bookingDatasource.getAvailableSlots(query);
      if (!res.success) {
        throw new AppError({
          message: res.message || 'Müsait saatler alınamadı.',
          statusCode: res.statusCode,
        });
      }
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'Müsait saatler alınamadı.');
    }
  }

  async createAppointment(payload: CreateAppointmentRequestDto): Promise<AppointmentItem> {
    try {
      const res = await bookingDatasource.createAppointment(payload);
      if (!res.success || !res.data) {
        throw new AppError({
          message: res.message || 'Randevu oluşturulamadı.',
          statusCode: res.statusCode,
          validationErrors: res.errors ?? [],
        });
      }
      return res.data;
    } catch (error) {
      throw normalizeError(error, 'Randevu oluşturulurken bir hata oluştu.');
    }
  }

  async getMyAppointments(): Promise<AppointmentItem[]> {
    try {
      const res = await bookingDatasource.getMyAppointments();
      return res.data ?? [];
    } catch (error) {
      throw normalizeError(error, 'Randevularınız alınamadı.');
    }
  }

  async getMyFavoriteBranchIds(): Promise<string[]> {
    try {
      const res = await bookingDatasource.getMyFavoriteBranchIds();
      return res.data ?? [];
    } catch {
      return [];
    }
  }

  async toggleFavorite(branchId: string): Promise<boolean> {
    try {
      const res = await bookingDatasource.toggleFavorite(branchId);
      if (!res.success || !res.data) {
        throw new AppError({
          message: res.message || 'Favori güncellenemedi.',
          statusCode: res.statusCode,
        });
      }
      return res.data.isFavorited;
    } catch (error) {
      throw normalizeError(error, 'Favori durumu değiştirilemedi.');
    }
  }
}

export const bookingRepository: IBookingRepository = new BookingRepository();
