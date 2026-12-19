using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace BarberBooking.Business.Notifications
{
    /// <summary>
    /// Resend REST API (https://api.resend.com/emails) üzerinden e-posta gönderir.
    /// Email:Provider=Resend ve Email:ApiKey tanımlandığında otomatik devreye girer.
    /// </summary>
    public sealed class ResendEmailSender : IEmailSender, IDisposable
    {
        private readonly HttpClient _httpClient;
        private readonly string _fromHeader;
        private readonly ILogger<ResendEmailSender> _logger;

        public ResendEmailSender(IConfiguration configuration, ILogger<ResendEmailSender> logger)
        {
            _logger = logger;

            var apiKey = configuration["Email:ApiKey"]?.Trim()
                ?? throw new InvalidOperationException("Email:ApiKey ayarı Resend sağlayıcısı için zorunludur.");

            var fromAddress = configuration["Email:FromAddress"]?.Trim();
            if (string.IsNullOrWhiteSpace(fromAddress))
            {
                fromAddress = "onboarding@resend.dev";
            }

            var fromName = configuration["Email:FromName"]?.Trim();
            _fromHeader = string.IsNullOrWhiteSpace(fromName)
                ? fromAddress
                : $"{fromName} <{fromAddress}>";

            var baseUrl = configuration["Email:BaseUrl"]?.Trim();
            if (string.IsNullOrWhiteSpace(baseUrl))
            {
                baseUrl = "https://api.resend.com";
            }

            var handler = new SocketsHttpHandler
            {
                PooledConnectionLifetime = TimeSpan.FromMinutes(2)
            };

            _httpClient = new HttpClient(handler)
            {
                BaseAddress = new Uri(baseUrl.TrimEnd('/') + "/"),
                Timeout = TimeSpan.FromSeconds(15)
            };
            _httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
        }

        public async Task SendEmailAsync(string toEmail, string subject, string body, CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(toEmail)) return;

            var payload = new
            {
                from = _fromHeader,
                to = new[] { toEmail.Trim() },
                subject = subject,
                text = body,
                html = EmailTemplateHelper.BuildHtml(subject, body)
            };

            try
            {
                using var response = await _httpClient.PostAsJsonAsync("emails", payload, cancellationToken);
                if (!response.IsSuccessStatusCode)
                {
                    var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);
                    _logger.LogWarning(
                        "Resend e-posta gönderimi başarısız oldu. StatusCode={StatusCode}, To={To}, Response={Response}",
                        (int)response.StatusCode,
                        toEmail,
                        responseBody);
                }
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
            {
                _logger.LogWarning(ex, "Resend e-posta isteği sırasında ağ/zaman aşımı hatası oluştu. To={To}", toEmail);
            }
        }

        public void Dispose()
        {
            _httpClient.Dispose();
        }
    }
}
