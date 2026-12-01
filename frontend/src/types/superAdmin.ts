export interface MonthlyRevenuePoint {
  year: number;
  month: number;
  label: string;
  revenue: number;
  completedAppointments: number;
}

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
  currentMonthRevenue: number;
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
  currentMonthRevenue: number;
  previousMonthRevenue: number;
  monthlyRevenueChangePercent: number | null;
  selectedYear: number;
  selectedYearRevenue: number;
  monthlyRevenue: MonthlyRevenuePoint[];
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

export interface SuperAdminBranchStats {
  id: string;
  name: string;
  city: string;
  district: string;
  address: string;
  isActive: boolean;
  createdAt: string;
  staffCount: number;
  serviceCount: number;
  totalAppointments: number;
  completedAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  cancelledAppointments: number;
  noShowAppointments: number;
  totalRevenue: number;
  currentMonthRevenue: number;
  averageRating: number;
  reviewCount: number;
}

export interface SuperAdminBusinessDetail {
  id: string;
  name: string;
  description: string | null;
  email: string | null;
  phoneNumber: string;
  websiteUrl: string | null;
  logoUrl: string | null;
  isActive: boolean;
  createdAt: string;
  ownerName: string | null;
  ownerEmail: string | null;
  ownerPhone: string | null;
  activePlanName: string | null;
  subscriptionEndDate: string | null;
  totalBranches: number;
  activeBranches: number;
  totalStaff: number;
  totalServices: number;
  totalAppointments: number;
  completedAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  cancelledAppointments: number;
  noShowAppointments: number;
  totalRevenue: number;
  currentMonthRevenue: number;
  previousMonthRevenue: number;
  monthlyRevenueChangePercent: number | null;
  selectedYear: number;
  selectedYearRevenue: number;
  monthlyRevenue: MonthlyRevenuePoint[];
  averageRating: number;
  reviewCount: number;
  branches: SuperAdminBranchStats[];
}

export interface SystemLogEntry {
  id: number;
  timestamp: string;
  level: string;
  message: string;
  sourceContext: string | null;
  exception: string | null;
  requestMethod: string | null;
  requestPath: string | null;
  statusCode: number | null;
  elapsedMs: number | null;
  userEmail: string | null;
  tenantId: string | null;
  traceId: string | null;
}

export interface LiveLogsResponse {
  lastId: number;
  bufferCapacity: number;
  totalBuffered: number;
  items: SystemLogEntry[];
}

export interface LogFileInfo {
  fileName: string;
  sizeBytes: number;
  sizeMb: number;
  lastModified: string;
  isToday: boolean;
}

export interface LogFileContentResponse {
  fileName: string;
  sizeBytes: number;
  returnedCount: number;
  items: SystemLogEntry[];
}
