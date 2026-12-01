using BarberBooking.DataAccess.Repositories;
using BarberBooking.Entities.Appointments;
using BarberBooking.Entities.Businesses;
using BarberBooking.Entities.Common;
using BarberBooking.Entities.Identity;
using BarberBooking.Entities.Reviews;
using BarberBooking.Entities.Services;
using BarberBooking.Entities.Subscriptions;
using BarberBooking.Shared.DTOs.SuperAdmin;
using BarberBooking.Shared.Results;
using Microsoft.EntityFrameworkCore;
using BusinessEntity = BarberBooking.Entities.Businesses.Business;

namespace BarberBooking.Business.Services
{
    public class SuperAdminManager : ISuperAdminService
    {
        private static readonly TimeSpan TurkeyOffset = TimeSpan.FromHours(3);
        private static readonly string[] TurkishMonthLabels =
        {
            "Oca", "Şub", "Mar", "Nis", "May", "Haz",
            "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"
        };

        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentTenantService _tenantService;

        public SuperAdminManager(IUnitOfWork unitOfWork, ICurrentTenantService tenantService)
        {
            _unitOfWork = unitOfWork;
            _tenantService = tenantService;
        }

        public async Task<IDataResult<PlatformOverviewDto>> GetPlatformOverviewAsync(int? year = null, CancellationToken cancellationToken = default)
        {
            var now = DateTimeOffset.UtcNow;
            var trNow = now.ToOffset(TurkeyOffset);
            var selectedYear = Math.Clamp(year ?? trNow.Year, 2020, 2100);

            var currentMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).ToUniversalTime();
            var nextMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).AddMonths(1).ToUniversalTime();
            var prevMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).AddMonths(-1).ToUniversalTime();

            var bizQuery = _unitOfWork.Repository<BusinessEntity>().QueryAsNoTracking().IgnoreQueryFilters();
            var branchQuery = _unitOfWork.Repository<Branch>().QueryAsNoTracking().IgnoreQueryFilters();
            var userQuery = _unitOfWork.Repository<User>().QueryAsNoTracking().IgnoreQueryFilters();
            var apptQuery = _unitOfWork.Repository<Appointment>().QueryAsNoTracking().IgnoreQueryFilters();
            var subQuery = _unitOfWork.Repository<BusinessSubscription>().QueryAsNoTracking().IgnoreQueryFilters();
            var reviewQuery = _unitOfWork.Repository<Review>().QueryAsNoTracking().IgnoreQueryFilters();

            var totalBusinesses = await bizQuery.CountAsync(cancellationToken);
            var activeBusinesses = await bizQuery.CountAsync(b => b.IsActive, cancellationToken);
            var totalBranches = await branchQuery.CountAsync(cancellationToken);
            var activeBranches = await branchQuery.CountAsync(b => b.IsActive, cancellationToken);
            var totalUsers = await userQuery.CountAsync(cancellationToken);
            var activeUsers = await userQuery.CountAsync(u => u.IsActive, cancellationToken);

            var apptStats = await apptQuery
                .GroupBy(a => a.Status)
                .Select(g => new
                {
                    Status = g.Key,
                    Count = g.Count(),
                    Revenue = g.Sum(x => x.PriceSnapshot)
                })
                .ToListAsync(cancellationToken);

            var currentMonthRevenue = await apptQuery
                .Where(a => a.Status == AppointmentStatus.Completed &&
                            a.StartAt >= currentMonthStartUtc && a.StartAt < nextMonthStartUtc)
                .SumAsync(a => (decimal?)a.PriceSnapshot, cancellationToken) ?? 0m;

            var prevMonthRevenue = await apptQuery
                .Where(a => a.Status == AppointmentStatus.Completed &&
                            a.StartAt >= prevMonthStartUtc && a.StartAt < currentMonthStartUtc)
                .SumAsync(a => (decimal?)a.PriceSnapshot, cancellationToken) ?? 0m;

            var monthlyPoints = await BuildYearlyMonthlyRevenueAsync(apptQuery, selectedYear, cancellationToken);

            var activeSubscriptions = await subQuery.CountAsync(
                s => (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial) && s.EndDate > now,
                cancellationToken);

            var reviewStats = await reviewQuery
                .GroupBy(_ => 1)
                .Select(g => new { Count = g.Count(), Avg = g.Average(r => (double)r.Rating) })
                .FirstOrDefaultAsync(cancellationToken);

            var recentBizResult = await GetBusinessesAsync(null, null, 0, 5, cancellationToken);

            var overview = new PlatformOverviewDto
            {
                TotalBusinesses = totalBusinesses,
                ActiveBusinesses = activeBusinesses,
                TotalBranches = totalBranches,
                ActiveBranches = activeBranches,
                TotalUsers = totalUsers,
                ActiveUsers = activeUsers,
                TotalAppointments = apptStats.Sum(x => x.Count),
                CompletedAppointments = apptStats.FirstOrDefault(x => x.Status == AppointmentStatus.Completed)?.Count ?? 0,
                PendingAppointments = apptStats.FirstOrDefault(x => x.Status == AppointmentStatus.Pending)?.Count ?? 0,
                TotalPlatformRevenue = apptStats.FirstOrDefault(x => x.Status == AppointmentStatus.Completed)?.Revenue ?? 0m,
                CurrentMonthRevenue = currentMonthRevenue,
                PreviousMonthRevenue = prevMonthRevenue,
                MonthlyRevenueChangePercent = CalculateChangePercent(currentMonthRevenue, prevMonthRevenue),
                SelectedYear = selectedYear,
                SelectedYearRevenue = monthlyPoints.Sum(m => m.Revenue),
                MonthlyRevenue = monthlyPoints,
                ActiveSubscriptions = activeSubscriptions,
                TotalReviews = reviewStats?.Count ?? 0,
                AveragePlatformRating = reviewStats != null ? Math.Round(reviewStats.Avg, 1) : 0.0,
                RecentBusinesses = recentBizResult.Data?.ToList() ?? new List<SuperAdminBusinessItemDto>()
            };

            return DataResult<PlatformOverviewDto>.Ok(overview);
        }

        public async Task<IDataResult<IReadOnlyList<SuperAdminBusinessItemDto>>> GetBusinessesAsync(
            string? search = null,
            bool? isActive = null,
            int skip = 0,
            int take = 20,
            CancellationToken cancellationToken = default)
        {
            var safeSkip = Math.Max(0, skip);
            var safeTake = Math.Clamp(take, 1, 100);
            var now = DateTimeOffset.UtcNow;

            var query = _unitOfWork.Repository<BusinessEntity>().QueryAsNoTracking().IgnoreQueryFilters();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var pattern = $"%{search.Trim()}%";
                query = query.Where(b =>
                    EF.Functions.ILike(b.Name, pattern) ||
                    EF.Functions.ILike(b.Email, pattern) ||
                    EF.Functions.ILike(b.PhoneNumber, pattern));
            }

            if (isActive.HasValue)
            {
                query = query.Where(b => b.IsActive == isActive.Value);
            }

            var businesses = await query
                .OrderByDescending(b => b.CreatedAt)
                .Skip(safeSkip)
                .Take(safeTake)
                .Select(b => new
                {
                    b.Id,
                    b.Name,
                    b.Email,
                    b.PhoneNumber,
                    b.IsActive,
                    b.CreatedAt
                })
                .ToListAsync(cancellationToken);

            if (businesses.Count == 0)
            {
                return DataResult<IReadOnlyList<SuperAdminBusinessItemDto>>.Ok(Array.Empty<SuperAdminBusinessItemDto>());
            }

            var bizIds = businesses.Select(b => b.Id).ToList();

            var branchCounts = await _unitOfWork.Repository<Branch>().QueryAsNoTracking().IgnoreQueryFilters()
                .Where(br => bizIds.Contains(br.BusinessId))
                .GroupBy(br => br.BusinessId)
                .Select(g => new { BusinessId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.BusinessId, x => x.Count, cancellationToken);

            var staffCounts = await _unitOfWork.Repository<StaffProfile>().QueryAsNoTracking().IgnoreQueryFilters()
                .Where(sp => bizIds.Contains(sp.BusinessMember.BusinessId) && sp.BusinessMember.IsActive)
                .GroupBy(sp => sp.BusinessMember.BusinessId)
                .Select(g => new { BusinessId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.BusinessId, x => x.Count, cancellationToken);

            var trNow = now.ToOffset(TurkeyOffset);
            var currentMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).ToUniversalTime();
            var nextMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).AddMonths(1).ToUniversalTime();

            var apptStats = await _unitOfWork.Repository<Appointment>().QueryAsNoTracking().IgnoreQueryFilters()
                .Where(a => bizIds.Contains(a.BusinessId))
                .GroupBy(a => a.BusinessId)
                .Select(g => new
                {
                    BusinessId = g.Key,
                    TotalAppointments = g.Count(),
                    TotalRevenue = g.Where(x => x.Status == AppointmentStatus.Completed).Sum(x => x.PriceSnapshot),
                    CurrentMonthRevenue = g.Where(x => x.Status == AppointmentStatus.Completed &&
                                                       x.StartAt >= currentMonthStartUtc &&
                                                       x.StartAt < nextMonthStartUtc)
                                           .Sum(x => x.PriceSnapshot)
                })
                .ToDictionaryAsync(x => x.BusinessId, cancellationToken);

            var activeSubs = await _unitOfWork.Repository<BusinessSubscription>().QueryAsNoTracking().IgnoreQueryFilters()
                .Where(s => bizIds.Contains(s.BusinessId) &&
                            (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial) &&
                            s.EndDate > now)
                .OrderByDescending(s => s.EndDate)
                .Select(s => new { s.BusinessId, PlanName = s.Plan.Name, s.EndDate })
                .ToListAsync(cancellationToken);

            var subLookup = activeSubs
                .GroupBy(s => s.BusinessId)
                .ToDictionary(g => g.Key, g => g.First());

            var result = businesses.Select(b =>
            {
                apptStats.TryGetValue(b.Id, out var aStat);
                subLookup.TryGetValue(b.Id, out var sub);

                return new SuperAdminBusinessItemDto
                {
                    Id = b.Id,
                    Name = b.Name,
                    Email = b.Email,
                    PhoneNumber = b.PhoneNumber,
                    IsActive = b.IsActive,
                    CreatedAt = b.CreatedAt,
                    BranchCount = branchCounts.TryGetValue(b.Id, out var bc) ? bc : 0,
                    StaffCount = staffCounts.TryGetValue(b.Id, out var sc) ? sc : 0,
                    TotalAppointments = aStat?.TotalAppointments ?? 0,
                    TotalRevenue = aStat?.TotalRevenue ?? 0m,
                    CurrentMonthRevenue = aStat?.CurrentMonthRevenue ?? 0m,
                    ActivePlanName = sub?.PlanName,
                    SubscriptionEndDate = sub?.EndDate
                };
            }).ToList();

            return DataResult<IReadOnlyList<SuperAdminBusinessItemDto>>.Ok(result);
        }

        public async Task<IDataResult<SuperAdminBusinessDetailDto>> GetBusinessDetailAsync(Guid businessId, int? year = null, CancellationToken cancellationToken = default)
        {
            var now = DateTimeOffset.UtcNow;
            var trNow = now.ToOffset(TurkeyOffset);
            var selectedYear = Math.Clamp(year ?? trNow.Year, 2020, 2100);
            var currentMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).ToUniversalTime();
            var nextMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).AddMonths(1).ToUniversalTime();
            var prevMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).AddMonths(-1).ToUniversalTime();

            var business = await _unitOfWork.Repository<BusinessEntity>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(b => b.Id == businessId)
                .Select(b => new
                {
                    b.Id,
                    b.Name,
                    b.Description,
                    b.Email,
                    b.PhoneNumber,
                    b.WebsiteUrl,
                    b.LogoUrl,
                    b.IsActive,
                    b.CreatedAt
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (business == null)
            {
                return DataResult<SuperAdminBusinessDetailDto>.Fail("İşletme bulunamadı.", 404);
            }

            // İşletme sahibi bilgisi (BusinessOwner rolüne sahip veya ilk üye)
            var owner = await _unitOfWork.Repository<BusinessMember>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(bm => bm.BusinessId == businessId && bm.IsActive)
                .OrderByDescending(bm => bm.User.UserRoles.Any(ur => ur.Role.Name == "BusinessOwner"))
                .ThenBy(bm => bm.CreatedAt)
                .Select(bm => new
                {
                    FullName = (bm.User.FirstName + " " + bm.User.LastName).Trim(),
                    bm.User.Email,
                    bm.User.PhoneNumber
                })
                .FirstOrDefaultAsync(cancellationToken);

            // Aktif abonelik
            var activeSub = await _unitOfWork.Repository<BusinessSubscription>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(s => s.BusinessId == businessId &&
                            (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial) &&
                            s.EndDate > now)
                .OrderByDescending(s => s.EndDate)
                .Select(s => new { PlanName = s.Plan.Name, s.EndDate })
                .FirstOrDefaultAsync(cancellationToken);

            // Şubeler
            var branches = await _unitOfWork.Repository<Branch>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(br => br.BusinessId == businessId)
                .OrderByDescending(br => br.IsActive)
                .ThenBy(br => br.Name)
                .Select(br => new
                {
                    br.Id,
                    br.Name,
                    br.City,
                    br.District,
                    br.Address,
                    br.IsActive,
                    br.CreatedAt
                })
                .ToListAsync(cancellationToken);

            var branchIds = branches.Select(b => b.Id).ToList();

            // Şube bazlı personel sayısı
            var staffByBranch = branchIds.Count == 0
                ? new Dictionary<Guid, int>()
                : await _unitOfWork.Repository<StaffBranchAssignment>().QueryAsNoTracking()
                    .IgnoreQueryFilters()
                    .Where(sba => branchIds.Contains(sba.BranchId) && sba.StaffProfile.BusinessMember.IsActive)
                    .GroupBy(sba => sba.BranchId)
                    .Select(g => new { BranchId = g.Key, Count = g.Count() })
                    .ToDictionaryAsync(x => x.BranchId, x => x.Count, cancellationToken);

            var totalStaff = await _unitOfWork.Repository<StaffProfile>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .CountAsync(sp => sp.BusinessMember.BusinessId == businessId && sp.BusinessMember.IsActive, cancellationToken);

            // Şube bazlı hizmet sayısı ve toplam hizmet sayısı
            var totalServices = await _unitOfWork.Repository<Service>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .CountAsync(s => s.BusinessId == businessId && s.IsActive, cancellationToken);

            var servicesByBranch = branchIds.Count == 0
                ? new Dictionary<Guid, int>()
                : await _unitOfWork.Repository<BranchService>().QueryAsNoTracking()
                    .IgnoreQueryFilters()
                    .Where(bs => branchIds.Contains(bs.BranchId) && bs.IsActive)
                    .GroupBy(bs => bs.BranchId)
                    .Select(g => new { BranchId = g.Key, Count = g.Count() })
                    .ToDictionaryAsync(x => x.BranchId, x => x.Count, cancellationToken);

            // Şube + durum bazlı randevu istatistikleri (tek SQL sorgusu)
            var bizApptQuery = _unitOfWork.Repository<Appointment>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(a => a.BusinessId == businessId);

            var apptStats = await bizApptQuery
                .GroupBy(a => new { a.BranchId, a.Status })
                .Select(g => new
                {
                    g.Key.BranchId,
                    g.Key.Status,
                    Count = g.Count(),
                    Revenue = g.Sum(x => x.PriceSnapshot),
                    CurrentMonthRevenue = g.Where(x => x.StartAt >= currentMonthStartUtc && x.StartAt < nextMonthStartUtc)
                                           .Sum(x => x.PriceSnapshot)
                })
                .ToListAsync(cancellationToken);

            var currentMonthRevenue = apptStats
                .Where(x => x.Status == AppointmentStatus.Completed)
                .Sum(x => x.CurrentMonthRevenue);

            var prevMonthRevenue = await bizApptQuery
                .Where(a => a.Status == AppointmentStatus.Completed &&
                            a.StartAt >= prevMonthStartUtc && a.StartAt < currentMonthStartUtc)
                .SumAsync(a => (decimal?)a.PriceSnapshot, cancellationToken) ?? 0m;

            var monthlyPoints = await BuildYearlyMonthlyRevenueAsync(bizApptQuery, selectedYear, cancellationToken);

            // Şube bazlı yorum / puan istatistikleri (tek SQL sorgusu)
            var reviewStatsByBranch = await _unitOfWork.Repository<Review>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(r => r.BusinessId == businessId)
                .GroupBy(r => r.Appointment.BranchId)
                .Select(g => new
                {
                    BranchId = g.Key,
                    Count = g.Count(),
                    SumRating = g.Sum(r => r.Rating),
                    AvgRating = g.Average(r => (double)r.Rating)
                })
                .ToDictionaryAsync(x => x.BranchId, cancellationToken);

            var branchDtos = branches.Select(br =>
            {
                var brAppts = apptStats.Where(x => x.BranchId == br.Id).ToList();
                reviewStatsByBranch.TryGetValue(br.Id, out var brReview);

                return new SuperAdminBranchStatsDto
                {
                    Id = br.Id,
                    Name = br.Name,
                    City = br.City,
                    District = br.District,
                    Address = br.Address,
                    IsActive = br.IsActive,
                    CreatedAt = br.CreatedAt,
                    StaffCount = staffByBranch.TryGetValue(br.Id, out var sc) ? sc : 0,
                    ServiceCount = servicesByBranch.TryGetValue(br.Id, out var svc) ? svc : totalServices,
                    TotalAppointments = brAppts.Sum(x => x.Count),
                    CompletedAppointments = brAppts.FirstOrDefault(x => x.Status == AppointmentStatus.Completed)?.Count ?? 0,
                    PendingAppointments = brAppts.FirstOrDefault(x => x.Status == AppointmentStatus.Pending)?.Count ?? 0,
                    ConfirmedAppointments = brAppts.FirstOrDefault(x => x.Status == AppointmentStatus.Confirmed)?.Count ?? 0,
                    CancelledAppointments = brAppts.FirstOrDefault(x => x.Status == AppointmentStatus.Cancelled)?.Count ?? 0,
                    NoShowAppointments = brAppts.FirstOrDefault(x => x.Status == AppointmentStatus.NoShow)?.Count ?? 0,
                    TotalRevenue = brAppts.FirstOrDefault(x => x.Status == AppointmentStatus.Completed)?.Revenue ?? 0m,
                    CurrentMonthRevenue = brAppts.FirstOrDefault(x => x.Status == AppointmentStatus.Completed)?.CurrentMonthRevenue ?? 0m,
                    AverageRating = brReview != null ? Math.Round(brReview.AvgRating, 1) : 0.0,
                    ReviewCount = brReview?.Count ?? 0
                };
            }).ToList();

            var totalReviews = reviewStatsByBranch.Values.Sum(x => x.Count);
            var totalRatingSum = reviewStatsByBranch.Values.Sum(x => x.SumRating);

            var detail = new SuperAdminBusinessDetailDto
            {
                Id = business.Id,
                Name = business.Name,
                Description = business.Description,
                Email = business.Email,
                PhoneNumber = business.PhoneNumber,
                WebsiteUrl = business.WebsiteUrl,
                LogoUrl = business.LogoUrl,
                IsActive = business.IsActive,
                CreatedAt = business.CreatedAt,
                OwnerName = owner?.FullName,
                OwnerEmail = owner?.Email,
                OwnerPhone = owner?.PhoneNumber,
                ActivePlanName = activeSub?.PlanName,
                SubscriptionEndDate = activeSub?.EndDate,
                TotalBranches = branches.Count,
                ActiveBranches = branches.Count(b => b.IsActive),
                TotalStaff = totalStaff,
                TotalServices = totalServices,
                TotalAppointments = apptStats.Sum(x => x.Count),
                CompletedAppointments = apptStats.Where(x => x.Status == AppointmentStatus.Completed).Sum(x => x.Count),
                PendingAppointments = apptStats.Where(x => x.Status == AppointmentStatus.Pending).Sum(x => x.Count),
                ConfirmedAppointments = apptStats.Where(x => x.Status == AppointmentStatus.Confirmed).Sum(x => x.Count),
                CancelledAppointments = apptStats.Where(x => x.Status == AppointmentStatus.Cancelled).Sum(x => x.Count),
                NoShowAppointments = apptStats.Where(x => x.Status == AppointmentStatus.NoShow).Sum(x => x.Count),
                TotalRevenue = apptStats.Where(x => x.Status == AppointmentStatus.Completed).Sum(x => x.Revenue),
                CurrentMonthRevenue = currentMonthRevenue,
                PreviousMonthRevenue = prevMonthRevenue,
                MonthlyRevenueChangePercent = CalculateChangePercent(currentMonthRevenue, prevMonthRevenue),
                SelectedYear = selectedYear,
                SelectedYearRevenue = monthlyPoints.Sum(m => m.Revenue),
                MonthlyRevenue = monthlyPoints,
                ReviewCount = totalReviews,
                AverageRating = totalReviews > 0 ? Math.Round((double)totalRatingSum / totalReviews, 1) : 0.0,
                Branches = branchDtos
            };

            return DataResult<SuperAdminBusinessDetailDto>.Ok(detail);
        }

        public async Task<IResult> ToggleBusinessStatusAsync(Guid businessId, CancellationToken cancellationToken = default)
        {
            var bizRepo = _unitOfWork.Repository<BusinessEntity>();
            var business = await bizRepo.Query()
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(b => b.Id == businessId, cancellationToken);

            if (business == null)
            {
                return Result.Fail("İşletme bulunamadı.", 404);
            }

            business.IsActive = !business.IsActive;
            bizRepo.Update(business);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return Result.Ok(business.IsActive ? "İşletme aktifleştirildi." : "İşletme askıya alındı.");
        }

        public async Task<IDataResult<IReadOnlyList<SuperAdminUserItemDto>>> GetUsersAsync(
            string? search = null,
            string? role = null,
            int skip = 0,
            int take = 20,
            CancellationToken cancellationToken = default)
        {
            var safeSkip = Math.Max(0, skip);
            var safeTake = Math.Clamp(take, 1, 100);
            var now = DateTimeOffset.UtcNow;

            var query = _unitOfWork.Repository<User>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var pattern = $"%{search.Trim()}%";
                query = query.Where(u =>
                    EF.Functions.ILike(u.FirstName, pattern) ||
                    EF.Functions.ILike(u.LastName, pattern) ||
                    EF.Functions.ILike(u.Email, pattern) ||
                    (u.PhoneNumber != null && EF.Functions.ILike(u.PhoneNumber, pattern)));
            }

            if (!string.IsNullOrWhiteSpace(role))
            {
                var roleTrimmed = role.Trim();
                query = query.Where(u => u.UserRoles.Any(ur => ur.Role.Name == roleTrimmed));
            }

            var users = await query
                .OrderByDescending(u => u.CreatedAt)
                .Skip(safeSkip)
                .Take(safeTake)
                .ToListAsync(cancellationToken);

            if (users.Count == 0)
            {
                return DataResult<IReadOnlyList<SuperAdminUserItemDto>>.Ok(Array.Empty<SuperAdminUserItemDto>());
            }

            var userIds = users.Select(u => u.Id).ToList();
            var memberLookup = (await _unitOfWork.Repository<BusinessMember>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(bm => userIds.Contains(bm.UserId) && bm.IsActive)
                .Select(bm => new { bm.UserId, BusinessName = bm.Business.Name })
                .ToListAsync(cancellationToken))
                .GroupBy(x => x.UserId)
                .ToDictionary(g => g.Key, g => g.First().BusinessName);

            var result = users.Select(u => new SuperAdminUserItemDto
            {
                Id = u.Id,
                FullName = $"{u.FirstName} {u.LastName}".Trim(),
                Email = u.Email,
                PhoneNumber = u.PhoneNumber ?? string.Empty,
                IsActive = u.IsActive,
                IsLockedOut = u.LockoutEnd.HasValue && u.LockoutEnd.Value > now,
                CreatedAt = u.CreatedAt,
                Roles = u.UserRoles.Select(ur => ur.Role.Name).Distinct().ToList(),
                BusinessName = memberLookup.TryGetValue(u.Id, out var bizName) ? bizName : null
            }).ToList();

            return DataResult<IReadOnlyList<SuperAdminUserItemDto>>.Ok(result);
        }

        public async Task<IResult> ToggleUserStatusAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            if (_tenantService.UserId.HasValue && _tenantService.UserId.Value == userId)
            {
                return Result.Fail("Kendi SuperAdmin hesabınızı pasife alamazsınız.", 400);
            }

            var userRepo = _unitOfWork.Repository<User>();
            var user = await userRepo.Query()
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);

            if (user == null)
            {
                return Result.Fail("Kullanıcı bulunamadı.", 404);
            }

            user.IsActive = !user.IsActive;
            userRepo.Update(user);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            // Pasife alınan kullanıcının tüm aktif refresh token'larını iptal et
            if (!user.IsActive)
            {
                var nowUtc = DateTime.UtcNow;
                await _unitOfWork.Repository<RefreshToken>().Query()
                    .IgnoreQueryFilters()
                    .Where(rt => rt.UserId == userId && rt.RevokedAt == null)
                    .ExecuteUpdateAsync(s => s.SetProperty(rt => rt.RevokedAt, nowUtc), cancellationToken);
            }

            return Result.Ok(user.IsActive ? "Kullanıcı aktifleştirildi." : "Kullanıcı pasife alındı.");
        }

        public async Task<IResult> UnlockUserAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            var userRepo = _unitOfWork.Repository<User>();
            var user = await userRepo.Query()
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);

            if (user == null)
            {
                return Result.Fail("Kullanıcı bulunamadı.", 404);
            }

            user.FailedLoginAttempts = 0;
            user.LockoutEnd = null;
            userRepo.Update(user);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return Result.Ok("Kullanıcı hesap kilidi kaldırıldı.");
        }

        public async Task<IDataResult<IReadOnlyList<SuperAdminPlanItemDto>>> GetPlansAsync(CancellationToken cancellationToken = default)
        {
            var now = DateTimeOffset.UtcNow;
            var plans = await _unitOfWork.Repository<SubscriptionPlan>().QueryAsNoTracking()
                .OrderBy(p => p.MonthlyPrice)
                .ToListAsync(cancellationToken);

            var planIds = plans.Select(p => p.Id).ToList();
            var subscriberCounts = planIds.Count == 0
                ? new Dictionary<Guid, int>()
                : await _unitOfWork.Repository<BusinessSubscription>().QueryAsNoTracking()
                    .IgnoreQueryFilters()
                    .Where(s => planIds.Contains(s.PlanId) &&
                                (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial) &&
                                s.EndDate > now)
                    .GroupBy(s => s.PlanId)
                    .Select(g => new { PlanId = g.Key, Count = g.Count() })
                    .ToDictionaryAsync(x => x.PlanId, x => x.Count, cancellationToken);

            var result = plans.Select(p => new SuperAdminPlanItemDto
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                MonthlyPrice = p.MonthlyPrice,
                AnnualPrice = p.AnnualPrice,
                MaxBranchCount = p.MaxBranchCount,
                MaxStaffPerBranch = p.MaxStaffPerBranch,
                MaxMonthlyAppointments = p.MaxMonthlyAppointments,
                HasSmsNotification = p.HasSmsNotification,
                HasAdvancedReporting = p.HasAdvancedReporting,
                IsActive = p.IsActive,
                ActiveSubscriberCount = subscriberCounts.TryGetValue(p.Id, out var c) ? c : 0
            }).ToList();

            return DataResult<IReadOnlyList<SuperAdminPlanItemDto>>.Ok(result);
        }

        public async Task<IDataResult<SuperAdminPlanItemDto>> CreatePlanAsync(SaveSubscriptionPlanRequestDto request, CancellationToken cancellationToken = default)
        {
            var validationError = ValidatePlanRequest(request);
            if (validationError != null)
            {
                return DataResult<SuperAdminPlanItemDto>.Fail(validationError, 400);
            }

            var plan = new SubscriptionPlan
            {
                Id = Guid.NewGuid(),
                Name = request.Name.Trim(),
                Description = request.Description?.Trim(),
                MonthlyPrice = request.MonthlyPrice,
                AnnualPrice = request.AnnualPrice,
                MaxBranchCount = request.MaxBranchCount,
                MaxStaffPerBranch = request.MaxStaffPerBranch,
                MaxMonthlyAppointments = request.MaxMonthlyAppointments,
                HasSmsNotification = request.HasSmsNotification,
                HasAdvancedReporting = request.HasAdvancedReporting,
                IsActive = request.IsActive
            };

            await _unitOfWork.Repository<SubscriptionPlan>().AddAsync(plan, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return DataResult<SuperAdminPlanItemDto>.Ok(MapPlan(plan, 0), "Abonelik paketi oluşturuldu.");
        }

        public async Task<IDataResult<SuperAdminPlanItemDto>> UpdatePlanAsync(Guid planId, SaveSubscriptionPlanRequestDto request, CancellationToken cancellationToken = default)
        {
            var validationError = ValidatePlanRequest(request);
            if (validationError != null)
            {
                return DataResult<SuperAdminPlanItemDto>.Fail(validationError, 400);
            }

            var planRepo = _unitOfWork.Repository<SubscriptionPlan>();
            var plan = await planRepo.GetByIdAsync(planId, cancellationToken);
            if (plan == null)
            {
                return DataResult<SuperAdminPlanItemDto>.Fail("Abonelik paketi bulunamadı.", 404);
            }

            plan.Name = request.Name.Trim();
            plan.Description = request.Description?.Trim();
            plan.MonthlyPrice = request.MonthlyPrice;
            plan.AnnualPrice = request.AnnualPrice;
            plan.MaxBranchCount = request.MaxBranchCount;
            plan.MaxStaffPerBranch = request.MaxStaffPerBranch;
            plan.MaxMonthlyAppointments = request.MaxMonthlyAppointments;
            plan.HasSmsNotification = request.HasSmsNotification;
            plan.HasAdvancedReporting = request.HasAdvancedReporting;
            plan.IsActive = request.IsActive;

            planRepo.Update(plan);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            var now = DateTimeOffset.UtcNow;
            var activeCount = await _unitOfWork.Repository<BusinessSubscription>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .CountAsync(s => s.PlanId == planId &&
                                 (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial) &&
                                 s.EndDate > now, cancellationToken);

            return DataResult<SuperAdminPlanItemDto>.Ok(MapPlan(plan, activeCount), "Abonelik paketi güncellendi.");
        }

        private static string? ValidatePlanRequest(SaveSubscriptionPlanRequestDto request)
        {
            if (string.IsNullOrWhiteSpace(request.Name)) return "Paket adı zorunludur.";
            if (request.MonthlyPrice < 0 || request.AnnualPrice < 0) return "Fiyatlar negatif olamaz.";
            if (request.MaxBranchCount < 1) return "Maksimum şube sayısı en az 1 olmalıdır.";
            if (request.MaxStaffPerBranch < 1) return "Şube başı maksimum personel sayısı en az 1 olmalıdır.";
            if (request.MaxMonthlyAppointments < 1) return "Aylık maksimum randevu limiti en az 1 olmalıdır.";
            return null;
        }

        private static SuperAdminPlanItemDto MapPlan(SubscriptionPlan p, int activeCount) => new()
        {
            Id = p.Id,
            Name = p.Name,
            Description = p.Description,
            MonthlyPrice = p.MonthlyPrice,
            AnnualPrice = p.AnnualPrice,
            MaxBranchCount = p.MaxBranchCount,
            MaxStaffPerBranch = p.MaxStaffPerBranch,
            MaxMonthlyAppointments = p.MaxMonthlyAppointments,
            HasSmsNotification = p.HasSmsNotification,
            HasAdvancedReporting = p.HasAdvancedReporting,
            IsActive = p.IsActive,
            ActiveSubscriberCount = activeCount
        };

        private static double? CalculateChangePercent(decimal current, decimal previous)
        {
            if (previous <= 0m) return current > 0m ? 100.0 : 0.0;
            return Math.Round((double)((current - previous) / previous * 100m), 1);
        }

        private static async Task<List<MonthlyRevenuePointDto>> BuildYearlyMonthlyRevenueAsync(
            IQueryable<Appointment> baseQuery,
            int year,
            CancellationToken cancellationToken)
        {
            var yearStartUtc = new DateTimeOffset(year, 1, 1, 0, 0, 0, TurkeyOffset).ToUniversalTime();
            var yearEndUtc = new DateTimeOffset(year + 1, 1, 1, 0, 0, 0, TurkeyOffset).ToUniversalTime();

            // SQL tarafında Türkiye (UTC+3) ay bazlı toplama (en fazla 12 satır döner)
            var grouped = await baseQuery
                .Where(a => a.Status == AppointmentStatus.Completed &&
                            a.StartAt >= yearStartUtc && a.StartAt < yearEndUtc)
                .GroupBy(a => a.StartAt.AddHours(3).Month)
                .Select(g => new
                {
                    Month = g.Key,
                    Revenue = g.Sum(x => x.PriceSnapshot),
                    Count = g.Count()
                })
                .ToDictionaryAsync(x => x.Month, cancellationToken);

            var points = new List<MonthlyRevenuePointDto>(12);
            for (var m = 1; m <= 12; m++)
            {
                grouped.TryGetValue(m, out var row);
                points.Add(new MonthlyRevenuePointDto
                {
                    Year = year,
                    Month = m,
                    Label = TurkishMonthLabels[m - 1],
                    Revenue = row?.Revenue ?? 0m,
                    CompletedAppointments = row?.Count ?? 0
                });
            }

            return points;
        }
    }
}
