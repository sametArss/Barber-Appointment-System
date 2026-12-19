using BarberBooking.Business.Services;
using BarberBooking.Shared.DTOs.Subscriptions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;

namespace BarberBooking.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SubscriptionsController : ControllerBase
    {
        private readonly ISubscriptionService _subscriptionService;
        private readonly IConfiguration _configuration;

        public SubscriptionsController(ISubscriptionService subscriptionService, IConfiguration configuration)
        {
            _subscriptionService = subscriptionService;
            _configuration = configuration;
        }

        [HttpGet("plans")]
        [AllowAnonymous]
        public async Task<IActionResult> GetPlans(CancellationToken cancellationToken)
        {
            var result = await _subscriptionService.GetActivePlansAsync(cancellationToken);
            return Ok(result);
        }

        [HttpGet("my-subscription")]
        [Authorize(Roles = "BusinessOwner,BusinessManager")]
        public async Task<IActionResult> GetMySubscription(CancellationToken cancellationToken)
        {
            var result = await _subscriptionService.GetCurrentSubscriptionAsync(cancellationToken);
            if (!result.Success)
            {
                return StatusCode(result.StatusCode, result);
            }

            return Ok(result);
        }

        [HttpPost("subscribe")]
        [Authorize(Roles = "BusinessOwner")]
        public async Task<IActionResult> Subscribe([FromBody] SubscribeRequestDto request, CancellationToken cancellationToken)
        {
            var result = await _subscriptionService.SubscribeAsync(request, cancellationToken);
            if (!result.Success)
            {
                return StatusCode(result.StatusCode, result);
            }

            return Ok(result);
        }

        /// <summary>
        /// iyzico 3D Secure / Checkout Form tamamlandığında iyzico tarafından çağrılan geri dönüş (callback) ucu.
        /// Ödemeyi sunucu tarafından iyzico API'sine doğrulatarak aboneliği aktifleştirir ve işletme paneline yönlendirir.
        /// </summary>
        [HttpPost("iyzico-callback")]
        [AllowAnonymous]
        public async Task<IActionResult> IyzicoCallback([FromForm] string? token, CancellationToken cancellationToken)
        {
            var frontendBase = (_configuration["Payment:FrontendBaseUrl"]
                ?? _configuration["Cors:AllowedOrigins:0"]
                ?? "http://localhost:3000").Trim().TrimEnd('/');

            var result = await _subscriptionService.CompleteIyzicoCallbackAsync(token ?? string.Empty, cancellationToken);
            if (result.Success)
            {
                return Redirect($"{frontendBase}/admin/subscription?payment=success");
            }

            var encodedReason = Uri.EscapeDataString(result.Message ?? "Ödeme tamamlanamadı.");
            return Redirect($"{frontendBase}/admin/subscription?payment=failed&reason={encodedReason}");
        }

        [HttpPost("cancel")]
        [Authorize(Roles = "BusinessOwner")]
        public async Task<IActionResult> Cancel([FromBody] string reason, CancellationToken cancellationToken)
        {
            var result = await _subscriptionService.CancelSubscriptionAsync(reason, cancellationToken);
            if (!result.Success)
            {
                return StatusCode(result.StatusCode, result);
            }

            return Ok(result);
        }
    }
}