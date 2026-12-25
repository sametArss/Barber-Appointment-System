export const AppointmentStatus = {
  Pending: 1,
  Confirmed: 2,
  Completed: 3,
  Cancelled: 4,
  NoShow: 5,
} as const;

export type AppointmentStatus = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export interface NearbyBranchesQueryDto {
  latitude: number;
  longitude: number;
  radiusKm?: number;
  queryText?: string;
  city?: string;
  district?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface BranchSearchResponseDto {
  branchId: string;
  businessId: string;
  businessName: string;
  businessDescription?: string | null;
  branchName: string;
  address: string;
  city: string;
  district: string;
  phoneNumber: string;
  longitude: number;
  latitude: number;
  distanceMeters: number;
  distanceKm: number;
  averageRating?: number;
  totalReviewCount?: number;
  offeredServices: string[];
  coverImageUrl?: string | null;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  whatsAppPhone?: string | null;
}

export interface BranchServiceResponseDto {
  id: string;
  branchId: string;
  serviceId: string;
  serviceName: string;
  description: string | null;
  finalPrice: number;
  finalDurationMinutes: number;
  isActive: boolean;
}

export interface StaffResponseDto {
  id: string;
  businessMemberId: string;
  userId: string;
  businessId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  biography: string | null;
  profileImageUrl: string | null;
  isBookable: boolean;
  assignedBranchIds: string[];
  assignedServiceIds?: string[];
  assignedServiceNames?: string[];
}

export interface AvailableSlotsQueryDto {
  branchId: string;
  staffProfileId: string;
  serviceId: string;
  date: string;
}

export interface AvailableSlotDto {
  startTime: string;
  endTime: string;
  startAtUtc: string;
  endAtUtc: string;
}

export interface CreateAppointmentRequestDto {
  branchId: string;
  staffProfileId: string;
  serviceId: string;
  startAt: string;
}

export interface AppointmentResponseDto {
  id: string;
  customerUserId: string;
  customerFullName: string;
  customerPhoneNumber: string;
  businessId: string;
  branchId: string;
  branchName: string;
  staffProfileId: string;
  staffFullName: string;
  serviceId: string;
  serviceName: string;
  startAt: string;
  endAt: string;
  priceSnapshot: number;
  durationSnapshot: number;
  status: AppointmentStatus;
  statusName: string;
  cancellationReason: string | null;
  hasReview?: boolean;
}

export interface ReviewResponseDto {
  id: string;
  appointmentId: string;
  customerUserId: string;
  customerFullName: string;
  businessId: string;
  branchId: string;
  branchName: string;
  staffProfileId: string;
  staffFullName: string;
  serviceName: string;
  rating: number;
  comment: string | null;
  createdDate: string;
}

export interface BusinessMediaItemDto {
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

export interface FavoriteToggleResponseDto {
  branchId: string;
  isFavorited: boolean;
}
