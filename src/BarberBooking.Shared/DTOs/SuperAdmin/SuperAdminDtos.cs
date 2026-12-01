namespace BarberBooking.Shared.DTOs.SuperAdmin
{
    public class MonthlyRevenuePointDto
    {
        public int Year { get; set; }
        public int Month { get; set; }
        public string Label { get; set; } = string.Empty;
        public decimal Revenue { get; set; }
        public int CompletedAppointments { get; set; }
    }

    public class PlatformOverviewDto
    {
        public int TotalBusinesses { get; set; }
        public int ActiveBusinesses { get; set; }
        public int TotalBranches { get; set; }
        public int ActiveBranches { get; set; }
        public int TotalUsers { get; set; }
        public int ActiveUsers { get; set; }
        public int TotalAppointments { get; set; }
        public int CompletedAppointments { get; set; }
        public int PendingAppointments { get; set; }
        public decimal TotalPlatformRevenue { get; set; }
        public decimal CurrentMonthRevenue { get; set; }
        public decimal PreviousMonthRevenue { get; set; }
        public double? MonthlyRevenueChangePercent { get; set; }
        public int SelectedYear { get; set; }
        public decimal SelectedYearRevenue { get; set; }
        public List<MonthlyRevenuePointDto> MonthlyRevenue { get; set; } = new();
        public int ActiveSubscriptions { get; set; }
        public int TotalReviews { get; set; }
        public double AveragePlatformRating { get; set; }
        public List<SuperAdminBusinessItemDto> RecentBusinesses { get; set; } = new();
    }

    public class SuperAdminBusinessItemDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public DateTimeOffset CreatedAt { get; set; }
        public int BranchCount { get; set; }
        public int StaffCount { get; set; }
        public int TotalAppointments { get; set; }
        public decimal TotalRevenue { get; set; }
        public decimal CurrentMonthRevenue { get; set; }
        public string? ActivePlanName { get; set; }
        public DateTimeOffset? SubscriptionEndDate { get; set; }
    }

    public class SuperAdminUserItemDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public bool IsLockedOut { get; set; }
        public DateTimeOffset CreatedAt { get; set; }
        public List<string> Roles { get; set; } = new();
        public string? BusinessName { get; set; }
    }

    public class SuperAdminPlanItemDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal MonthlyPrice { get; set; }
        public decimal AnnualPrice { get; set; }
        public int MaxBranchCount { get; set; }
        public int MaxStaffPerBranch { get; set; }
        public int MaxMonthlyAppointments { get; set; }
        public bool HasSmsNotification { get; set; }
        public bool HasAdvancedReporting { get; set; }
        public bool IsActive { get; set; }
        public int ActiveSubscriberCount { get; set; }
    }

    public class SaveSubscriptionPlanRequestDto
    {
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal MonthlyPrice { get; set; }
        public decimal AnnualPrice { get; set; }
        public int MaxBranchCount { get; set; }
        public int MaxStaffPerBranch { get; set; }
        public int MaxMonthlyAppointments { get; set; }
        public bool HasSmsNotification { get; set; }
        public bool HasAdvancedReporting { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class SuperAdminBusinessDetailDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? Email { get; set; }
        public string PhoneNumber { get; set; } = string.Empty;
        public string? WebsiteUrl { get; set; }
        public string? LogoUrl { get; set; }
        public bool IsActive { get; set; }
        public DateTimeOffset CreatedAt { get; set; }

        // Owner info
        public string? OwnerName { get; set; }
        public string? OwnerEmail { get; set; }
        public string? OwnerPhone { get; set; }

        // Subscription
        public string? ActivePlanName { get; set; }
        public DateTimeOffset? SubscriptionEndDate { get; set; }

        // Aggregated KPIs
        public int TotalBranches { get; set; }
        public int ActiveBranches { get; set; }
        public int TotalStaff { get; set; }
        public int TotalServices { get; set; }
        public int TotalAppointments { get; set; }
        public int CompletedAppointments { get; set; }
        public int PendingAppointments { get; set; }
        public int ConfirmedAppointments { get; set; }
        public int CancelledAppointments { get; set; }
        public int NoShowAppointments { get; set; }
        public decimal TotalRevenue { get; set; }
        public decimal CurrentMonthRevenue { get; set; }
        public decimal PreviousMonthRevenue { get; set; }
        public double? MonthlyRevenueChangePercent { get; set; }
        public int SelectedYear { get; set; }
        public decimal SelectedYearRevenue { get; set; }
        public List<MonthlyRevenuePointDto> MonthlyRevenue { get; set; } = new();
        public double AverageRating { get; set; }
        public int ReviewCount { get; set; }

        public List<SuperAdminBranchStatsDto> Branches { get; set; } = new();
    }

    public class SuperAdminBranchStatsDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string City { get; set; } = string.Empty;
        public string District { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public DateTimeOffset CreatedAt { get; set; }
        public int StaffCount { get; set; }
        public int ServiceCount { get; set; }
        public int TotalAppointments { get; set; }
        public int CompletedAppointments { get; set; }
        public int PendingAppointments { get; set; }
        public int ConfirmedAppointments { get; set; }
        public int CancelledAppointments { get; set; }
        public int NoShowAppointments { get; set; }
        public decimal TotalRevenue { get; set; }
        public decimal CurrentMonthRevenue { get; set; }
        public double AverageRating { get; set; }
        public int ReviewCount { get; set; }
    }

    public class SystemLogEntryDto
    {
        public long Id { get; set; }
        public DateTimeOffset Timestamp { get; set; }
        public string Level { get; set; } = "INF";
        public string Message { get; set; } = string.Empty;
        public string? SourceContext { get; set; }
        public string? Exception { get; set; }
        public string? RequestMethod { get; set; }
        public string? RequestPath { get; set; }
        public int? StatusCode { get; set; }
        public double? ElapsedMs { get; set; }
        public string? UserEmail { get; set; }
        public string? TenantId { get; set; }
        public string? TraceId { get; set; }
    }

    public class LiveLogsResponseDto
    {
        public long LastId { get; set; }
        public int BufferCapacity { get; set; }
        public int TotalBuffered { get; set; }
        public List<SystemLogEntryDto> Items { get; set; } = new();
    }

    public class LogFileInfoDto
    {
        public string FileName { get; set; } = string.Empty;
        public long SizeBytes { get; set; }
        public double SizeMb { get; set; }
        public DateTimeOffset LastModified { get; set; }
        public bool IsToday { get; set; }
    }

    public class LogFileContentResponseDto
    {
        public string FileName { get; set; } = string.Empty;
        public long SizeBytes { get; set; }
        public int ReturnedCount { get; set; }
        public List<SystemLogEntryDto> Items { get; set; } = new();
    }
}
