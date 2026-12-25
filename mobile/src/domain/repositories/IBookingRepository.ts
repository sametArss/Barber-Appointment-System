import type {
  AppointmentItem,
  BranchPhoto,
  BranchReview,
  BranchServiceItem,
  BranchSummary,
  StaffMember,
  TimeSlot,
} from '@/domain/entities/booking';
import type {
  AvailableSlotsQueryDto,
  CreateAppointmentRequestDto,
  NearbyBranchesQueryDto,
} from '@/types/booking';

export interface ISearchRepository {
  getNearbyBranches(query: NearbyBranchesQueryDto): Promise<BranchSummary[]>;
  getBranch(branchId: string): Promise<BranchSummary>;
}

export interface IBookingRepository {
  getBranchServices(branchId: string): Promise<BranchServiceItem[]>;
  getBranchStaff(branchId: string): Promise<StaffMember[]>;
  getBranchReviews(branchId: string): Promise<BranchReview[]>;
  getBranchGallery(branchId: string): Promise<BranchPhoto[]>;
  getAvailableSlots(query: AvailableSlotsQueryDto): Promise<TimeSlot[]>;
  createAppointment(payload: CreateAppointmentRequestDto): Promise<AppointmentItem>;
  getMyAppointments(): Promise<AppointmentItem[]>;
  getMyFavoriteBranchIds(): Promise<string[]>;
  toggleFavorite(branchId: string): Promise<boolean>;
}
