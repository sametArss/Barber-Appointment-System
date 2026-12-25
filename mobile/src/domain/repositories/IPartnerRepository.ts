import type { AppointmentItem, BranchPhoto } from '@/domain/entities/booking';
import type {
  EmployeeWorkplaceDto,
  PartnerBranchDto,
  UpdateAppointmentStatusRequestDto,
  UploadMediaFileInput,
} from '@/types';

export interface IPartnerRepository {
  getMyBranches(): Promise<PartnerBranchDto[]>;
  getMyWorkplaces(): Promise<EmployeeWorkplaceDto[]>;
  getBranchAppointments(branchId: string, date: string): Promise<AppointmentItem[]>;
  getMyWorkAppointments(): Promise<AppointmentItem[]>;
  updateAppointmentStatus(
    payload: UpdateAppointmentStatusRequestDto,
    isManager: boolean,
  ): Promise<void>;
  getBusinessMedia(branchId?: string): Promise<BranchPhoto[]>;
  uploadBranchPhoto(input: UploadMediaFileInput): Promise<BranchPhoto>;
  setCoverPhoto(mediaId: string): Promise<void>;
  deletePhoto(mediaId: string): Promise<void>;
}
