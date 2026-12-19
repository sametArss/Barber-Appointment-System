using BarberBooking.Shared.DTOs.Subscriptions;
using BarberBooking.Shared.Results;

namespace BarberBooking.Business.Services
{
    public interface ISubscriptionService
    {
        Task<IDataResult<IReadOnlyList<SubscriptionPlanDto>>> GetActivePlansAsync(CancellationToken cancellationToken = default);
        Task<IDataResult<BusinessSubscriptionDetailsDto>> GetCurrentSubscriptionAsync(CancellationToken cancellationToken = default);
        Task<IDataResult<SubscribeResponseDto>> SubscribeAsync(SubscribeRequestDto request, CancellationToken cancellationToken = default);
        Task<IResult> CompleteIyzicoCallbackAsync(string token, CancellationToken cancellationToken = default);
        Task<IResult> CancelSubscriptionAsync(string reason, CancellationToken cancellationToken = default);
        Task<IResult> CheckBranchLimitAsync(Guid businessId, CancellationToken cancellationToken = default);
        Task<IResult> CheckStaffLimitAsync(Guid businessId, Guid branchId, CancellationToken cancellationToken = default);
        Task<IResult> CheckMonthlyAppointmentLimitAsync(Guid businessId, CancellationToken cancellationToken = default);
        Task<IResult> CheckAdvancedReportingAccessAsync(Guid businessId, CancellationToken cancellationToken = default);
    }
}