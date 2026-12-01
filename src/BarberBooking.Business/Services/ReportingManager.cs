using BarberBooking.DataAccess.Repositories;
using BarberBooking.Entities.Appointments;
using BarberBooking.Entities.Common;
using BarberBooking.Entities.Reviews;
using BarberBooking.Shared.DTOs.Reporting;
using BarberBooking.Shared.DTOs.SuperAdmin;
using BarberBooking.Shared.Results;
using Microsoft.EntityFrameworkCore;

namespace BarberBooking.Business.Services
{
    public class ReportingManager : IReportingService
    {
        private static readonly TimeSpan TurkeyOffset = TimeSpan.FromHours(3);
        private static readonly string[] TurkishMonthLabels =
        {
            "Oca", "Şub", "Mar", "Nis", "May", "Haz",
            "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"
        };

        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentTenantService _tenantService;

        public ReportingManager(IUnitOfWork unitOfWork, ICurrentTenantService tenantService)
        {
            _unitOfWork = unitOfWork;
            _tenantService = tenantService;
        }

        public async Task<IDataResult<DashboardSummaryResponseDto>> GetDashboardSummaryAsync(DashboardSummaryQueryDto query, CancellationToken cancellationToken = default)
        {
            var businessId = _tenantService.BusinessId;
            if (!businessId.HasValue)
            {
                return DataResult<DashboardSummaryResponseDto>.Fail("İşletme yetkiniz bulunamadı.", 403);
            }

            var appointmentsQuery = _unitOfWork.Repository<Appointment>().QueryAsNoTracking()
                .Where(a => a.BusinessId == businessId.Value);

            if (query.StartDate.HasValue)
            {
                var startUtc = query.StartDate.Value.ToUniversalTime();
                appointmentsQuery = appointmentsQuery.Where(a => a.StartAt >= startUtc);
            }

            if (query.EndDate.HasValue)
            {
                var endUtc = query.EndDate.Value.ToUniversalTime();
                appointmentsQuery = appointmentsQuery.Where(a => a.StartAt <= endUtc);
            }

            if (query.BranchId.HasValue)
            {
                appointmentsQuery = appointmentsQuery.Where(a => a.BranchId == query.BranchId.Value);
            }

            // 1) SQL-side durum özeti (RAM'e en fazla 5 satır gelir)
            var statusAggs = await appointmentsQuery
                .GroupBy(a => a.Status)
                .Select(g => new
                {
                    Status = g.Key,
                    Count = g.Count(),
                    Revenue = g.Sum(x => x.PriceSnapshot)
                })
                .ToListAsync(cancellationToken);

            var total = statusAggs.Sum(x => x.Count);
            var completed = statusAggs.FirstOrDefault(x => x.Status == AppointmentStatus.Completed)?.Count ?? 0;
            var cancelled = statusAggs.FirstOrDefault(x => x.Status == AppointmentStatus.Cancelled)?.Count ?? 0;
            var noShow = statusAggs.FirstOrDefault(x => x.Status == AppointmentStatus.NoShow)?.Count ?? 0;
            var totalRevenue = statusAggs.FirstOrDefault(x => x.Status == AppointmentStatus.Completed)?.Revenue ?? 0m;
            var cancellationRate = total > 0 ? Math.Round((double)(cancelled + noShow) / total * 100.0, 1) : 0.0;

            // 2) SQL-side en çok tercih edilen 5 hizmet
            var topServices = await appointmentsQuery
                .Where(a => a.Status == AppointmentStatus.Completed)
                .GroupBy(a => new { a.ServiceId, ServiceName = a.Service.Name })
                .Select(g => new TopServiceReportDto
                {
                    ServiceId = g.Key.ServiceId,
                    ServiceName = g.Key.ServiceName,
                    AppointmentCount = g.Count(),
                    TotalRevenue = g.Sum(x => x.PriceSnapshot)
                })
                .OrderByDescending(x => x.AppointmentCount)
                .Take(5)
                .ToListAsync(cancellationToken);

            // 3) SQL-side işletme ortalama puanı + personel puanları
            var reviewsQuery = _unitOfWork.Repository<Review>().QueryAsNoTracking()
                .Where(r => r.BusinessId == businessId.Value);

            if (query.BranchId.HasValue)
            {
                reviewsQuery = reviewsQuery.Where(r => r.Appointment.BranchId == query.BranchId.Value);
            }

            var overallReviewStats = await reviewsQuery
                .GroupBy(_ => 1)
                .Select(g => new
                {
                    Avg = g.Average(r => (double)r.Rating),
                    Count = g.Count()
                })
                .FirstOrDefaultAsync(cancellationToken);

            var businessAvgRating = overallReviewStats != null ? Math.Round(overallReviewStats.Avg, 1) : 0.0;

            var staffRatingMap = await reviewsQuery
                .GroupBy(r => r.Appointment.StaffProfileId)
                .Select(g => new
                {
                    StaffProfileId = g.Key,
                    Avg = g.Average(r => (double)r.Rating)
                })
                .ToDictionaryAsync(x => x.StaffProfileId, x => Math.Round(x.Avg, 1), cancellationToken);

            // 4) SQL-side personel performansı (RAM'e sadece personel sayısı kadar satır gelir)
            var staffAggs = await appointmentsQuery
                .GroupBy(a => new
                {
                    a.StaffProfileId,
                    FirstName = a.StaffProfile.BusinessMember.User.FirstName,
                    LastName = a.StaffProfile.BusinessMember.User.LastName
                })
                .Select(g => new
                {
                    g.Key.StaffProfileId,
                    g.Key.FirstName,
                    g.Key.LastName,
                    CompletedAppointments = g.Count(x => x.Status == AppointmentStatus.Completed),
                    TotalRevenue = g.Where(x => x.Status == AppointmentStatus.Completed).Sum(x => x.PriceSnapshot)
                })
                .OrderByDescending(x => x.TotalRevenue)
                .ToListAsync(cancellationToken);

            var staffPerformances = staffAggs.Select(s => new StaffPerformanceReportDto
            {
                StaffProfileId = s.StaffProfileId,
                StaffFullName = $"{s.FirstName} {s.LastName}".Trim(),
                CompletedAppointments = s.CompletedAppointments,
                TotalRevenue = s.TotalRevenue,
                AverageRating = staffRatingMap.TryGetValue(s.StaffProfileId, out var avg) ? avg : 0.0
            }).ToList();

            // 5) Türkiye (UTC+3) aylık ciro ve 12 aylık yıl bazlı dağılım
            var trNow = DateTimeOffset.UtcNow.ToOffset(TurkeyOffset);
            var selectedYear = Math.Clamp(query.Year ?? trNow.Year, 2020, 2100);
            var currentMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).ToUniversalTime();
            var nextMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).AddMonths(1).ToUniversalTime();
            var prevMonthStartUtc = new DateTimeOffset(trNow.Year, trNow.Month, 1, 0, 0, 0, TurkeyOffset).AddMonths(-1).ToUniversalTime();
            var yearStartUtc = new DateTimeOffset(selectedYear, 1, 1, 0, 0, 0, TurkeyOffset).ToUniversalTime();
            var yearEndUtc = new DateTimeOffset(selectedYear + 1, 1, 1, 0, 0, 0, TurkeyOffset).ToUniversalTime();

            var monthlyBaseQuery = _unitOfWork.Repository<Appointment>().QueryAsNoTracking()
                .Where(a => a.BusinessId == businessId.Value && a.Status == AppointmentStatus.Completed);

            if (query.BranchId.HasValue)
            {
                monthlyBaseQuery = monthlyBaseQuery.Where(a => a.BranchId == query.BranchId.Value);
            }

            var currentMonthRevenue = await monthlyBaseQuery
                .Where(a => a.StartAt >= currentMonthStartUtc && a.StartAt < nextMonthStartUtc)
                .SumAsync(a => (decimal?)a.PriceSnapshot, cancellationToken) ?? 0m;

            var prevMonthRevenue = await monthlyBaseQuery
                .Where(a => a.StartAt >= prevMonthStartUtc && a.StartAt < currentMonthStartUtc)
                .SumAsync(a => (decimal?)a.PriceSnapshot, cancellationToken) ?? 0m;

            var yearlyGrouped = await monthlyBaseQuery
                .Where(a => a.StartAt >= yearStartUtc && a.StartAt < yearEndUtc)
                .GroupBy(a => a.StartAt.AddHours(3).Month)
                .Select(g => new
                {
                    Month = g.Key,
                    Revenue = g.Sum(x => x.PriceSnapshot),
                    Count = g.Count()
                })
                .ToDictionaryAsync(x => x.Month, cancellationToken);

            var monthlyPoints = new List<MonthlyRevenuePointDto>(12);
            for (var m = 1; m <= 12; m++)
            {
                yearlyGrouped.TryGetValue(m, out var row);
                monthlyPoints.Add(new MonthlyRevenuePointDto
                {
                    Year = selectedYear,
                    Month = m,
                    Label = TurkishMonthLabels[m - 1],
                    Revenue = row?.Revenue ?? 0m,
                    CompletedAppointments = row?.Count ?? 0
                });
            }

            double? changePercent = prevMonthRevenue <= 0m
                ? (currentMonthRevenue > 0m ? 100.0 : 0.0)
                : Math.Round((double)((currentMonthRevenue - prevMonthRevenue) / prevMonthRevenue * 100m), 1);

            var response = new DashboardSummaryResponseDto
            {
                TotalRevenue = totalRevenue,
                CurrentMonthRevenue = currentMonthRevenue,
                PreviousMonthRevenue = prevMonthRevenue,
                MonthlyRevenueChangePercent = changePercent,
                SelectedYear = selectedYear,
                SelectedYearRevenue = monthlyPoints.Sum(p => p.Revenue),
                MonthlyRevenue = monthlyPoints,
                TotalAppointments = total,
                CompletedAppointments = completed,
                CancelledAppointments = cancelled,
                NoShowAppointments = noShow,
                CancellationRate = cancellationRate,
                AverageRating = businessAvgRating,
                TopServices = topServices,
                StaffPerformances = staffPerformances
            };

            return DataResult<DashboardSummaryResponseDto>.Ok(response);
        }
    }
}
