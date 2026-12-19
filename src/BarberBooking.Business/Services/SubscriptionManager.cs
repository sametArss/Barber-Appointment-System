using BarberBooking.Business.Caching;
using BarberBooking.Business.Payments;
using BarberBooking.DataAccess.Repositories;
using BarberBooking.Entities.Appointments;
using BarberBooking.Entities.Businesses;
using BarberBooking.Entities.Common;
using BarberBooking.Entities.Identity;
using BarberBooking.Entities.Subscriptions;
using BarberBooking.Shared.DTOs.Subscriptions;
using BarberBooking.Shared.Results;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace BarberBooking.Business.Services
{
    public class SubscriptionManager : ISubscriptionService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentTenantService _tenantService;
        private readonly ICacheService _cacheService;
        private readonly IPaymentGateway _paymentGateway;
        private readonly IConfiguration _configuration;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly ILogger<SubscriptionManager> _logger;

        public SubscriptionManager(
            IUnitOfWork unitOfWork,
            ICurrentTenantService tenantService,
            ICacheService cacheService,
            IPaymentGateway paymentGateway,
            IConfiguration configuration,
            IHttpContextAccessor httpContextAccessor,
            ILogger<SubscriptionManager> logger)
        {
            _unitOfWork = unitOfWork;
            _tenantService = tenantService;
            _cacheService = cacheService;
            _paymentGateway = paymentGateway;
            _configuration = configuration;
            _httpContextAccessor = httpContextAccessor;
            _logger = logger;
        }

        public async Task<IDataResult<IReadOnlyList<SubscriptionPlanDto>>> GetActivePlansAsync(CancellationToken cancellationToken = default)
        {
            const string cacheKey = "subscription-plans:active";
            var cached = await _cacheService.GetAsync<List<SubscriptionPlanDto>>(cacheKey, cancellationToken);
            if (cached != null)
            {
                return DataResult<IReadOnlyList<SubscriptionPlanDto>>.Ok(cached);
            }

            var plans = await _unitOfWork.Repository<SubscriptionPlan>().GetAsync(p => p.IsActive, cancellationToken);
            var response = plans.Select(p => new SubscriptionPlanDto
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
                IsActive = p.IsActive
            }).ToList();

            await _cacheService.SetAsync(cacheKey, response, TimeSpan.FromMinutes(30), cancellationToken);

            return DataResult<IReadOnlyList<SubscriptionPlanDto>>.Ok(response);
        }

        public async Task<IDataResult<BusinessSubscriptionDetailsDto>> GetCurrentSubscriptionAsync(CancellationToken cancellationToken = default)
        {
            var businessId = _tenantService.BusinessId;
            if (!businessId.HasValue)
            {
                return DataResult<BusinessSubscriptionDetailsDto>.Fail("İşletme yetkiniz bulunamadı.", 403);
            }

            var subscription = await _unitOfWork.Repository<BusinessSubscription>().Query()
                .Include(s => s.Plan)
                .Where(s => s.BusinessId == businessId.Value && (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial))
                .OrderByDescending(s => s.EndDate)
                .FirstOrDefaultAsync(cancellationToken);

            if (subscription == null)
            {
                return DataResult<BusinessSubscriptionDetailsDto>.Fail("Aktif bir abonelik planınız bulunamadı.", 404);
            }

            var branchCount = await _unitOfWork.Repository<Branch>()
                .CountAsync(b => b.BusinessId == businessId.Value && b.IsActive, cancellationToken);

            var staffCount = await _unitOfWork.Repository<StaffProfile>().Query()
                .CountAsync(sp => sp.BusinessMember.BusinessId == businessId.Value && sp.IsBookable, cancellationToken);

            var details = new BusinessSubscriptionDetailsDto
            {
                SubscriptionId = subscription.Id,
                BusinessId = subscription.BusinessId,
                PlanId = subscription.PlanId,
                PlanName = subscription.Plan.Name,
                Status = (int)subscription.Status,
                StatusName = subscription.Status.ToString(),
                BillingCycle = (int)subscription.BillingCycle,
                StartDate = subscription.StartDate,
                EndDate = subscription.EndDate,
                AutoRenew = subscription.AutoRenew,
                MaxBranchCount = subscription.Plan.MaxBranchCount,
                MaxStaffPerBranch = subscription.Plan.MaxStaffPerBranch,
                MaxMonthlyAppointments = subscription.Plan.MaxMonthlyAppointments,
                CurrentBranchCount = branchCount,
                CurrentStaffCount = staffCount
            };

            return DataResult<BusinessSubscriptionDetailsDto>.Ok(details);
        }

        public async Task<IDataResult<SubscribeResponseDto>> SubscribeAsync(SubscribeRequestDto request, CancellationToken cancellationToken = default)
        {
            var businessId = _tenantService.BusinessId;
            if (!businessId.HasValue)
            {
                return DataResult<SubscribeResponseDto>.Fail("İşletme yetkiniz bulunamadı.", 403);
            }

            if (!Enum.IsDefined(typeof(SubscriptionBillingCycle), request.BillingCycle))
            {
                return DataResult<SubscribeResponseDto>.Fail("Geçersiz faturalandırma dönemi.", 400);
            }

            var plan = await _unitOfWork.Repository<SubscriptionPlan>().GetByIdAsync(request.PlanId, cancellationToken);
            if (plan == null || !plan.IsActive)
            {
                return DataResult<SubscribeResponseDto>.Fail("Abonelik planı bulunamadı veya aktif değil.", 404);
            }

            var cycle = (SubscriptionBillingCycle)request.BillingCycle;
            var amount = cycle == SubscriptionBillingCycle.Annual ? plan.AnnualPrice : plan.MonthlyPrice;

            // Lokal/dev ortamında ödeme sağlayıcısı kapalıysa veya plan ücretsizse doğrudan aktifleştir
            if (!_paymentGateway.IsLivePaymentEnabled || amount <= 0)
            {
                await ActivateSubscriptionInternalAsync(businessId.Value, plan.Id, cycle, cancellationToken);

                return DataResult<SubscribeResponseDto>.Ok(
                    new SubscribeResponseDto
                    {
                        RequiresPayment = false,
                        ActivatedImmediately = true,
                        Amount = amount,
                        Currency = "TRY"
                    },
                    "Abonelik başarıyla başlatıldı.");
            }

            // Canlı ödeme (iyzico Checkout Form): ödeme oturumu başlat ve bekleyen işlemi Redis'e kaydet
            var userId = _tenantService.UserId;
            var user = userId.HasValue
                ? await _unitOfWork.Repository<User>().QueryAsNoTracking().FirstOrDefaultAsync(u => u.Id == userId.Value, cancellationToken)
                : null;
            var business = await _unitOfWork.Repository<Entities.Businesses.Business>().QueryAsNoTracking()
                .FirstOrDefaultAsync(b => b.Id == businessId.Value, cancellationToken);
            var firstBranch = await _unitOfWork.Repository<Branch>().QueryAsNoTracking()
                .FirstOrDefaultAsync(b => b.BusinessId == businessId.Value, cancellationToken);

            var httpContext = _httpContextAccessor.HttpContext;
            var callbackBaseUrl = _configuration["Payment:CallbackBaseUrl"]?.Trim().TrimEnd('/');
            if (string.IsNullOrWhiteSpace(callbackBaseUrl) && httpContext != null)
            {
                callbackBaseUrl = $"{httpContext.Request.Scheme}://{httpContext.Request.Host}";
            }

            if (string.IsNullOrWhiteSpace(callbackBaseUrl))
            {
                return DataResult<SubscribeResponseDto>.Fail("Ödeme geri dönüş adresi (Payment:CallbackBaseUrl) yapılandırılmamış.", 500);
            }

            var conversationId = $"sub-{businessId.Value:N}-{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}";
            var cycleLabel = cycle == SubscriptionBillingCycle.Annual ? "Yıllık" : "Aylık";
            var clientIp = httpContext?.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";

            var initResult = await _paymentGateway.InitializeCheckoutAsync(
                new PaymentCheckoutRequest
                {
                    ConversationId = conversationId,
                    BasketId = $"B-{Guid.NewGuid():N}"[..16],
                    Price = amount,
                    Currency = "TRY",
                    CallbackUrl = $"{callbackBaseUrl}/api/subscriptions/iyzico-callback",
                    ItemId = plan.Id.ToString("N"),
                    ItemName = $"MakasStudio {plan.Name} Planı ({cycleLabel})",
                    BuyerId = (userId ?? businessId.Value).ToString("N"),
                    BuyerFirstName = user?.FirstName ?? business?.Name ?? "İşletme",
                    BuyerLastName = user?.LastName ?? "Yöneticisi",
                    BuyerEmail = user?.Email ?? "bildirim@makasstudio.com",
                    BuyerPhone = user?.PhoneNumber ?? business?.PhoneNumber ?? "+905000000000",
                    BuyerCity = firstBranch?.City ?? "Istanbul",
                    BuyerAddress = firstBranch?.Address ?? "Turkiye",
                    BuyerIp = clientIp
                },
                cancellationToken);

            if (!initResult.Success || string.IsNullOrWhiteSpace(initResult.Token) || string.IsNullOrWhiteSpace(initResult.PaymentPageUrl))
            {
                return DataResult<SubscribeResponseDto>.Fail(
                    initResult.ErrorMessage ?? "Ödeme sayfası oluşturulamadı.",
                    502);
            }

            var pending = new PendingSubscriptionCheckout
            {
                BusinessId = businessId.Value,
                PlanId = plan.Id,
                BillingCycle = (int)cycle,
                ExpectedAmount = amount,
                ConversationId = conversationId
            };

            await _cacheService.SetAsync(
                BuildCheckoutCacheKey(initResult.Token),
                pending,
                TimeSpan.FromMinutes(30),
                cancellationToken);

            return DataResult<SubscribeResponseDto>.Ok(
                new SubscribeResponseDto
                {
                    RequiresPayment = true,
                    ActivatedImmediately = false,
                    PaymentPageUrl = initResult.PaymentPageUrl,
                    CheckoutToken = initResult.Token,
                    Amount = amount,
                    Currency = "TRY"
                },
                "Ödeme sayfasına yönlendiriliyorsunuz.");
        }

        public async Task<IResult> CompleteIyzicoCallbackAsync(string token, CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(token))
            {
                return Result.Fail("Geçersiz ödeme anahtarı.", 400);
            }

            var cacheKey = BuildCheckoutCacheKey(token.Trim());
            var pending = await _cacheService.GetAsync<PendingSubscriptionCheckout>(cacheKey, cancellationToken);
            if (pending == null)
            {
                return Result.Fail("Ödeme oturumu bulunamadı veya süresi doldu.", 400);
            }

            var verification = await _paymentGateway.RetrieveCheckoutResultAsync(
                token.Trim(),
                pending.ConversationId,
                cancellationToken);

            if (!verification.IsPaid)
            {
                _logger.LogWarning(
                    "iyzico abonelik ödemesi onaylanmadı. BusinessId={BusinessId}, Reason={Reason}",
                    pending.BusinessId,
                    verification.ErrorMessage);
                return Result.Fail(verification.ErrorMessage ?? "Ödeme tamamlanamadı.", 400);
            }

            if (verification.PaidPrice < pending.ExpectedAmount)
            {
                _logger.LogWarning(
                    "iyzico ödenen tutar beklenen tutardan düşük! BusinessId={BusinessId}, Paid={Paid}, Expected={Expected}",
                    pending.BusinessId,
                    verification.PaidPrice,
                    pending.ExpectedAmount);
                return Result.Fail("Ödenen tutar abonelik tutarıyla uyuşmuyor.", 400);
            }

            // Replay koruması: token'ı tek kullanımlık olarak temizle
            await _cacheService.RemoveAsync(cacheKey, cancellationToken);

            await ActivateSubscriptionInternalAsync(
                pending.BusinessId,
                pending.PlanId,
                (SubscriptionBillingCycle)pending.BillingCycle,
                cancellationToken);

            _logger.LogInformation(
                "iyzico abonelik ödemesi doğrulandı ve plan aktifleştirildi. BusinessId={BusinessId}, PlanId={PlanId}, PaymentId={PaymentId}",
                pending.BusinessId,
                pending.PlanId,
                verification.PaymentId);

            return Result.Ok("Ödeme onaylandı, aboneliğiniz aktifleştirildi.");
        }

        private async Task ActivateSubscriptionInternalAsync(
            Guid businessId,
            Guid planId,
            SubscriptionBillingCycle cycle,
            CancellationToken cancellationToken)
        {
            var now = DateTimeOffset.UtcNow;
            var endDate = cycle == SubscriptionBillingCycle.Annual ? now.AddYears(1) : now.AddMonths(1);

            // Önceki aktif abonelikleri sonlandır (IgnoreQueryFilters: callback'te tenant context yoktur)
            var existingSubs = await _unitOfWork.Repository<BusinessSubscription>().Query()
                .IgnoreQueryFilters()
                .Where(s => s.BusinessId == businessId &&
                            (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial))
                .ToListAsync(cancellationToken);

            foreach (var sub in existingSubs)
            {
                sub.Status = SubscriptionStatus.Cancelled;
                sub.CancelledAt = now;
                sub.CancellationReason = "Yeni plana geçiş yapıldı.";
            }

            var newSub = new BusinessSubscription
            {
                Id = Guid.NewGuid(),
                BusinessId = businessId,
                PlanId = planId,
                Status = SubscriptionStatus.Active,
                BillingCycle = cycle,
                StartDate = now,
                EndDate = endDate,
                AutoRenew = true
            };

            await _unitOfWork.Repository<BusinessSubscription>().AddAsync(newSub, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private static string BuildCheckoutCacheKey(string token) => $"payment:checkout:{token}";

        private sealed class PendingSubscriptionCheckout
        {
            public Guid BusinessId { get; set; }
            public Guid PlanId { get; set; }
            public int BillingCycle { get; set; }
            public decimal ExpectedAmount { get; set; }
            public string ConversationId { get; set; } = string.Empty;
        }

        public async Task<IResult> CancelSubscriptionAsync(string reason, CancellationToken cancellationToken = default)
        {
            var businessId = _tenantService.BusinessId;
            if (!businessId.HasValue)
            {
                return Result.Fail("İşletme yetkiniz bulunamadı.", 403);
            }

            var sub = await _unitOfWork.Repository<BusinessSubscription>().Query()
                .FirstOrDefaultAsync(s => s.BusinessId == businessId.Value &&
                                          (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial),
                                     cancellationToken);

            if (sub == null)
            {
                return Result.Fail("İptal edilecek aktif bir abonelik bulunamadı.", 404);
            }

            sub.AutoRenew = false;
            sub.CancelledAt = DateTimeOffset.UtcNow;
            sub.CancellationReason = string.IsNullOrWhiteSpace(reason) ? "Kullanıcı tarafından iptal edildi." : reason.Trim();
            sub.Status = SubscriptionStatus.Cancelled;

            _unitOfWork.Repository<BusinessSubscription>().Update(sub);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return Result.Ok("Aboneliğiniz iptal edildi.");
        }

        public async Task<IResult> CheckBranchLimitAsync(Guid businessId, CancellationToken cancellationToken = default)
        {
            var now = DateTimeOffset.UtcNow;
            var sub = await _unitOfWork.Repository<BusinessSubscription>().QueryAsNoTracking()
                .Include(s => s.Plan)
                .Where(s => s.BusinessId == businessId &&
                            (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial) &&
                            s.EndDate > now)
                .OrderByDescending(s => s.EndDate)
                .FirstOrDefaultAsync(cancellationToken);

            if (sub == null)
            {
                return Result.Fail("İşletmenizin aktif bir abonelik paketi bulunmuyor veya süresi dolmuş.", 403);
            }

            var currentCount = await _unitOfWork.Repository<Branch>()
                .CountAsync(b => b.BusinessId == businessId && b.IsActive, cancellationToken);

            if (currentCount >= sub.Plan.MaxBranchCount)
            {
                return Result.Fail($"Paketinizin maksimum şube limitine ({sub.Plan.MaxBranchCount}) ulaştınız. Lütfen paketinizi yükseltiniz.", 403);
            }

            return Result.Ok();
        }

        public async Task<IResult> CheckStaffLimitAsync(Guid businessId, Guid branchId, CancellationToken cancellationToken = default)
        {
            var now = DateTimeOffset.UtcNow;
            var sub = await _unitOfWork.Repository<BusinessSubscription>().QueryAsNoTracking()
                .Include(s => s.Plan)
                .Where(s => s.BusinessId == businessId &&
                            (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial) &&
                            s.EndDate > now)
                .OrderByDescending(s => s.EndDate)
                .FirstOrDefaultAsync(cancellationToken);

            if (sub == null)
            {
                return Result.Fail("İşletmenizin aktif bir abonelik paketi bulunmuyor veya süresi dolmuş.", 403);
            }

            var currentStaffInBranch = await _unitOfWork.Repository<StaffBranchAssignment>()
                .CountAsync(a => a.BranchId == branchId && a.StaffProfile.IsBookable, cancellationToken);

            if (currentStaffInBranch >= sub.Plan.MaxStaffPerBranch)
            {
                return Result.Fail($"Bu şube için maksimum çalışan limitine ({sub.Plan.MaxStaffPerBranch}) ulaştınız. Lütfen paketinizi yükseltiniz.", 403);
            }

            return Result.Ok();
        }

        public async Task<IResult> CheckMonthlyAppointmentLimitAsync(Guid businessId, CancellationToken cancellationToken = default)
        {
            var now = DateTimeOffset.UtcNow;
            var sub = await _unitOfWork.Repository<BusinessSubscription>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Include(s => s.Plan)
                .Where(s => s.BusinessId == businessId &&
                            (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial) &&
                            s.EndDate > now)
                .OrderByDescending(s => s.EndDate)
                .FirstOrDefaultAsync(cancellationToken);

            // Aktif abonelik yoksa veya sınırsız (<= 0) ise engelleme
            if (sub == null || sub.Plan.MaxMonthlyAppointments <= 0)
            {
                return Result.Ok();
            }

            var monthStartUtc = new DateTimeOffset(now.Year, now.Month, 1, 0, 0, 0, TimeSpan.Zero);
            var monthEndUtc = monthStartUtc.AddMonths(1);

            var currentMonthCount = await _unitOfWork.Repository<Appointment>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .CountAsync(a => a.BusinessId == businessId &&
                                 a.CreatedAt >= monthStartUtc &&
                                 a.CreatedAt < monthEndUtc &&
                                 a.Status != AppointmentStatus.Cancelled,
                            cancellationToken);

            if (currentMonthCount >= sub.Plan.MaxMonthlyAppointments)
            {
                return Result.Fail("Bu işletme aylık randevu limitine ulaşmıştır. Lütfen daha sonra tekrar deneyiniz.", 403);
            }

            return Result.Ok();
        }

        public async Task<IResult> CheckAdvancedReportingAccessAsync(Guid businessId, CancellationToken cancellationToken = default)
        {
            var now = DateTimeOffset.UtcNow;
            var sub = await _unitOfWork.Repository<BusinessSubscription>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Include(s => s.Plan)
                .Where(s => s.BusinessId == businessId &&
                            (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trial) &&
                            s.EndDate > now)
                .OrderByDescending(s => s.EndDate)
                .FirstOrDefaultAsync(cancellationToken);

            if (sub == null || !sub.Plan.HasAdvancedReporting)
            {
                return Result.Fail("Gelişmiş raporlama özelliği yalnızca Pro abonelik planında kullanılabilir.", 403);
            }

            return Result.Ok();
        }
    }
}