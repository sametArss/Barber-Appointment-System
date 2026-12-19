/**
 * Şube yanıt modeli (BranchResponseDto).
 */
export interface BranchResponse {
  id: string;
  businessId: string;
  name: string;
  address: string;
  city: string;
  district: string;
  phoneNumber: string;
  longitude: number;
  latitude: number;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  whatsAppPhone?: string | null;
  coverImageUrl?: string | null;
  isActive: boolean;
}

/**
 * İşletme abonelik planı (SubscriptionPlanDto).
 */
export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string | null;
  monthlyPrice: number;
  annualPrice: number;
  maxBranchCount: number;
  maxStaffPerBranch: number;
  maxMonthlyAppointments: number;
  hasSmsNotification: boolean;
  hasAdvancedReporting: boolean;
  isActive: boolean;
}

/**
 * GET /api/subscriptions/my-subscription yanıt modeli (BusinessSubscriptionDetailsDto).
 */
export interface BusinessSubscriptionDetails {
  subscriptionId: string;
  businessId: string;
  planId: string;
  planName: string;
  status: number;
  statusName: string;
  billingCycle: number;
  startDate: string;
  endDate: string;
  autoRenew: boolean;
  maxBranchCount: number;
  maxStaffPerBranch: number;
  maxMonthlyAppointments: number;
  currentBranchCount: number;
  currentStaffCount: number;
}

export interface SubscribeResponse {
  requiresPayment: boolean;
  activatedImmediately: boolean;
  paymentPageUrl?: string | null;
  checkoutToken?: string | null;
  amount: number;
  currency: string;
}

export interface BusinessProfileResponse {
  id: string;
  name: string;
  description: string | null;
  phoneNumber: string;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  whatsAppPhone?: string | null;
  isActive: boolean;
  branches?: BranchResponse[];
}

/**
 * POST /api/penalties istek modeli (CreatePenaltyRequestDto).
 * Reason: 1 = NoShow, 2 = LateCancellation, 3 = ManualByBusiness
 */
export interface CreatePenaltyRequest {
  customerUserId: string;
  appointmentId?: string | null;
  reason: 1 | 2 | 3;
  note?: string | null;
}

