using BarberBooking.Business.Services;
using BarberBooking.Shared.Results;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BarberBooking.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class MediaController : ControllerBase
    {
        private readonly IMediaService _mediaService;

        public MediaController(IMediaService mediaService)
        {
            _mediaService = mediaService;
        }

        [HttpGet("branch/{branchId:guid}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetBranchGallery([FromRoute] Guid branchId, CancellationToken cancellationToken)
        {
            var result = await _mediaService.GetPublicBranchGalleryAsync(branchId, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpGet("business/me")]
        [Authorize(Roles = "BusinessOwner,BusinessManager")]
        public async Task<IActionResult> GetMyBusinessMedia(
            [FromQuery] Guid? branchId = null,
            [FromQuery] bool sharedOnly = false,
            CancellationToken cancellationToken = default)
        {
            var result = await _mediaService.GetMyBusinessMediaAsync(branchId, sharedOnly, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpPost("upload")]
        [Authorize(Roles = "BusinessOwner,BusinessManager")]
        [RequestSizeLimit(6 * 1024 * 1024)] // 6 MB multipart ceiling (actual file limit 5 MB)
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> Upload(
            IFormFile? file,
            [FromForm] Guid? branchId = null,
            [FromForm] bool isCover = false,
            CancellationToken cancellationToken = default)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(Result.Fail("Lütfen yüklenecek bir fotoğraf seçiniz.", 400));
            }

            await using var stream = file.OpenReadStream();
            var result = await _mediaService.UploadAsync(stream, file.Length, branchId, isCover, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpPatch("{mediaId:guid}/cover")]
        [Authorize(Roles = "BusinessOwner,BusinessManager")]
        public async Task<IActionResult> SetCover([FromRoute] Guid mediaId, CancellationToken cancellationToken)
        {
            var result = await _mediaService.SetCoverAsync(mediaId, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }

        [HttpDelete("{mediaId:guid}")]
        [Authorize(Roles = "BusinessOwner,BusinessManager")]
        public async Task<IActionResult> Delete([FromRoute] Guid mediaId, CancellationToken cancellationToken)
        {
            var result = await _mediaService.DeleteAsync(mediaId, cancellationToken);
            if (!result.Success) return StatusCode(result.StatusCode, result);
            return Ok(result);
        }
    }
}
