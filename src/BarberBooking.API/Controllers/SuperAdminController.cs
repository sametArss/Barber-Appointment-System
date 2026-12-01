using BarberBooking.API.Logging;
using BarberBooking.Business.Services;
using BarberBooking.Shared.DTOs.SuperAdmin;
using BarberBooking.Shared.Results;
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
        private readonly InMemoryLogBuffer _liveLogBuffer;
        private readonly LogArchiveService _logArchiveService;

        public SuperAdminController(
            ISuperAdminService superAdminService,
            InMemoryLogBuffer liveLogBuffer,
            LogArchiveService logArchiveService)
        {
            _superAdminService = superAdminService;
            _liveLogBuffer = liveLogBuffer;
            _logArchiveService = logArchiveService;
        }

        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview([FromQuery] int? year = null, CancellationToken cancellationToken = default)
        {
            var result = await _superAdminService.GetPlatformOverviewAsync(year, cancellationToken);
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

        [HttpGet("businesses/{businessId:guid}")]
        public async Task<IActionResult> GetBusinessDetail(
            [FromRoute] Guid businessId,
            [FromQuery] int? year = null,
            CancellationToken cancellationToken = default)
        {
            var result = await _superAdminService.GetBusinessDetailAsync(businessId, year, cancellationToken);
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

        [HttpGet("logs/live")]
        public IActionResult GetLiveLogs(
            [FromQuery] long? sinceId = null,
            [FromQuery] int limit = 200,
            [FromQuery] string? level = null,
            [FromQuery] string? search = null)
        {
            var data = _liveLogBuffer.Query(sinceId, limit, level, search);
            return Ok(DataResult<LiveLogsResponseDto>.Ok(data));
        }

        [HttpGet("logs/files")]
        public IActionResult GetLogFiles()
        {
            var files = _logArchiveService.ListFiles();
            return Ok(DataResult<IReadOnlyList<LogFileInfoDto>>.Ok(files));
        }

        [HttpGet("logs/files/{fileName}")]
        public async Task<IActionResult> ReadLogFile(
            [FromRoute] string fileName,
            [FromQuery] int limit = 200,
            [FromQuery] string? level = null,
            [FromQuery] string? search = null,
            CancellationToken cancellationToken = default)
        {
            var content = await _logArchiveService.ReadFileAsync(fileName, limit, level, search, cancellationToken);
            if (content == null)
            {
                return NotFound(Result.Fail("Log dosyası bulunamadı veya geçersiz dosya adı.", 404));
            }
            return Ok(DataResult<LogFileContentResponseDto>.Ok(content));
        }

        [HttpGet("logs/files/{fileName}/download")]
        public IActionResult DownloadLogFile([FromRoute] string fileName)
        {
            var stream = _logArchiveService.OpenForDownload(fileName);
            if (stream == null)
            {
                return NotFound(Result.Fail("Log dosyası bulunamadı veya geçersiz dosya adı.", 404));
            }
            return File(stream, "application/x-ndjson", fileName);
        }
    }
}
