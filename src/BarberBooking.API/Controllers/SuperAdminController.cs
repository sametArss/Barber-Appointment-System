using BarberBooking.Business.Services;
using BarberBooking.Shared.DTOs.SuperAdmin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BarberBooking.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "SystemAdmin")]
    public class SuperAdminController : ControllerBase
    {
        private readonly ISuperAdminService _superAdminService;

        public SuperAdminController(ISuperAdminService superAdminService)
        {
            _superAdminService = superAdminService;
        }

        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview(CancellationToken cancellationToken)
        {
            var result = await _superAdminService.GetPlatformOverviewAsync(cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpGet("businesses")]
        public async Task<IActionResult> GetBusinesses(
            [FromQuery] string? search = null,
            [FromQuery] bool? isActive = null,
            [FromQuery] int skip = 0,
            [FromQuery] int take = 20,
            CancellationToken cancellationToken = default)
        {
            var result = await _superAdminService.GetBusinessesAsync(search, isActive, skip, take, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpPatch("businesses/{businessId:guid}/toggle-status")]
        public async Task<IActionResult> ToggleBusinessStatus([FromRoute] Guid businessId, CancellationToken cancellationToken)
        {
            var result = await _superAdminService.ToggleBusinessStatusAsync(businessId, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpGet("users")]
        public async Task<IActionResult> GetUsers(
            [FromQuery] string? search = null,
            [FromQuery] string? role = null,
            [FromQuery] int skip = 0,
            [FromQuery] int take = 20,
            CancellationToken cancellationToken = default)
        {
            var result = await _superAdminService.GetUsersAsync(search, role, skip, take, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpPatch("users/{userId:guid}/toggle-status")]
        public async Task<IActionResult> ToggleUserStatus([FromRoute] Guid userId, CancellationToken cancellationToken)
        {
            var result = await _superAdminService.ToggleUserStatusAsync(userId, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpPost("users/{userId:guid}/unlock")]
        public async Task<IActionResult> UnlockUser([FromRoute] Guid userId, CancellationToken cancellationToken)
        {
            var result = await _superAdminService.UnlockUserAsync(userId, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpGet("plans")]
        public async Task<IActionResult> GetPlans(CancellationToken cancellationToken)
        {
            var result = await _superAdminService.GetPlansAsync(cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpPost("plans")]
        public async Task<IActionResult> CreatePlan([FromBody] SaveSubscriptionPlanRequestDto request, CancellationToken cancellationToken)
        {
            var result = await _superAdminService.CreatePlanAsync(request, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpPut("plans/{planId:guid}")]
        public async Task<IActionResult> UpdatePlan([FromRoute] Guid planId, [FromBody] SaveSubscriptionPlanRequestDto request, CancellationToken cancellationToken)
        {
            var result = await _superAdminService.UpdatePlanAsync(planId, request, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }
    }
}
