import type { AppointmentStatus } from '@/types/booking';

export interface PartnerBranchDto {
  id: string;
  businessId: string;
  name: string;
  address: string;
  city: string;
  district: string;
  phoneNumber: string;
  isActive: boolean;
}

export interface EmployeeWorkplaceDto {
  staffProfileId: string;
  businessId: string;
  businessName: string;
  branchId: string;
  branchName: string;
  address: string;
  city: string;
  district: string;
  businessPhoneNumber: string;
  biography: string | null;
  isBookable: boolean;
}

export interface UpdateAppointmentStatusRequestDto {
  appointmentId: string;
  newStatus: AppointmentStatus;
  note?: string;
}

export interface UploadMediaFileInput {
  uri: string;
  name: string;
  type: string;
  branchId?: string;
  isCover?: boolean;
}
