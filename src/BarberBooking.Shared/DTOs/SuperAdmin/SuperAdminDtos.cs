namespace BarberBooking.Shared.DTOs.SuperAdmin
{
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
}
