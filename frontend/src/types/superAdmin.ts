export interface SuperAdminBusinessItem {
  id: string;
  name: string;
  email: string;
  phoneNumber: string;
  isActive: boolean;
  createdAt: string;
  branchCount: number;
  staffCount: number;
  totalAppointments: number;
  totalRevenue: number;
  activePlanName: string | null;
  subscriptionEndDate: string | null;
}

export interface PlatformOverview {
  totalBusinesses: number;
  activeBusinesses: number;
  totalBranches: number;
  activeBranches: number;
  totalUsers: number;
  activeUsers: number;
  totalAppointments: number;
  completedAppointments: number;
  pendingAppointments: number;
  totalPlatformRevenue: number;
  activeSubscriptions: number;
  totalReviews: number;
  averagePlatformRating: number;
  recentBusinesses: SuperAdminBusinessItem[];
}

export interface SuperAdminUserItem {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  isActive: boolean;
  isLockedOut: boolean;
  createdAt: string;
  roles: string[];
  businessName: string | null;
}

export interface SuperAdminPlanItem {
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
  activeSubscriberCount: number;
}

export interface SaveSubscriptionPlanRequest {
  name: string;
  description?: string | null;
  monthlyPrice: number;
  annualPrice: number;
  maxBranchCount: number;
  maxStaffPerBranch: number;
  maxMonthlyAppointments: number;
  hasSmsNotification: boolean;
  hasAdvancedReporting: boolean;
  isActive: boolean;
}
