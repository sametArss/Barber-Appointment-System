using BarberBooking.Shared.DTOs.SuperAdmin;
using BarberBooking.Shared.Results;

namespace BarberBooking.Business.Services
{
    public interface ISuperAdminService
    {
        Task<IDataResult<PlatformOverviewDto>> GetPlatformOverviewAsync(int? year = null, CancellationToken cancellationToken = default);
        Task<IDataResult<IReadOnlyList<SuperAdminBusinessItemDto>>> GetBusinessesAsync(string? search = null, bool? isActive = null, int skip = 0, int take = 20, CancellationToken cancellationToken = default);
        Task<IDataResult<SuperAdminBusinessDetailDto>> GetBusinessDetailAsync(Guid businessId, int? year = null, CancellationToken cancellationToken = default);
        Task<IResult> ToggleBusinessStatusAsync(Guid businessId, CancellationToken cancellationToken = default);
        Task<IDataResult<IReadOnlyList<SuperAdminUserItemDto>>> GetUsersAsync(string? search = null, string? role = null, int skip = 0, int take = 20, CancellationToken cancellationToken = default);
        Task<IResult> ToggleUserStatusAsync(Guid userId, CancellationToken cancellationToken = default);
        Task<IResult> UnlockUserAsync(Guid userId, CancellationToken cancellationToken = default);
        Task<IDataResult<IReadOnlyList<SuperAdminPlanItemDto>>> GetPlansAsync(CancellationToken cancellationToken = default);
        Task<IDataResult<SuperAdminPlanItemDto>> CreatePlanAsync(SaveSubscriptionPlanRequestDto request, CancellationToken cancellationToken = default);
        Task<IDataResult<SuperAdminPlanItemDto>> UpdatePlanAsync(Guid planId, SaveSubscriptionPlanRequestDto request, CancellationToken cancellationToken = default);
    }
}
