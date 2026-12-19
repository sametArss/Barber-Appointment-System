using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace BarberBooking.Business.Notifications
{
    /// <summary>
    /// Netgsm REST v2 JSON API (https://api.netgsm.com.tr/sms/rest/v2/send) üzerinden SMS gönderir.
    /// Sms:Provider=Netgsm ve Sms:UserCode, Sms:Password, Sms:MsgHeader tanımlandığında otomatik devreye girer.
    /// </summary>
    public sealed class NetgsmSmsSender : ISmsSender, IDisposable
    {
        private readonly HttpClient _httpClient;
        private readonly string _endpointUrl;
        private readonly string _msgHeader;
        private readonly ILogger<NetgsmSmsSender> _logger;

        public NetgsmSmsSender(IConfiguration configuration, ILogger<NetgsmSmsSender> logger)
        {
            _logger = logger;

            var userCode = configuration["Sms:UserCode"]?.Trim()
                ?? throw new InvalidOperationException("Sms:UserCode ayarı Netgsm sağlayıcısı için zorunludur.");

            var password = configuration["Sms:Password"]?.Trim()
                ?? throw new InvalidOperationException("Sms:Password ayarı Netgsm sağlayıcısı için zorunludur.");

            _msgHeader = configuration["Sms:MsgHeader"]?.Trim()
                ?? throw new InvalidOperationException("Sms:MsgHeader ayarı Netgsm sağlayıcısı için zorunludur.");

            var configuredUrl = configuration["Sms:ApiUrl"]?.Trim();
            _endpointUrl = string.IsNullOrWhiteSpace(configuredUrl)
                ? "https://api.netgsm.com.tr/sms/rest/v2/send"
                : configuredUrl;

            var handler = new SocketsHttpHandler
            {
                PooledConnectionLifetime = TimeSpan.FromMinutes(2)
            };

            _httpClient = new HttpClient(handler)
            {
                Timeout = TimeSpan.FromSeconds(15)
            };

            var basicToken = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{userCode}:{password}"));
            _httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", basicToken);
        }

        public async Task SendSmsAsync(string phoneNumber, string message, CancellationToken cancellationToken = default)
        {
            var normalizedPhone = NormalizeTurkishPhone(phoneNumber);
            if (string.IsNullOrWhiteSpace(normalizedPhone) || string.IsNullOrWhiteSpace(message))
            {
                return;
            }

            var payload = new
            {
                msgheader = _msgHeader,
                encoding = "TR",
                messages = new[]
                {
                    new
                    {
                        msg = message.Trim(),
                        no = normalizedPhone
                    }
                }
            };

            try
            {
                using var response = await _httpClient.PostAsJsonAsync(_endpointUrl, payload, cancellationToken);
                if (!response.IsSuccessStatusCode)
                {
                    var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);
                    _logger.LogWarning(
                        "Netgsm SMS gönderimi başarısız oldu. StatusCode={StatusCode}, Phone={Phone}, Response={Response}",
                        (int)response.StatusCode,
                        MaskPhone(normalizedPhone),
                        responseBody);
                }
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
            {
                _logger.LogWarning(
                    ex,
                    "Netgsm SMS isteği sırasında ağ/zaman aşımı hatası oluştu. Phone={Phone}",
                    MaskPhone(normalizedPhone));
            }
        }

        /// <summary>
        /// +90 5xx..., 05xx..., 905xx..., 5xx... formatlarını Netgsm'in beklediği 905xxxxxxxxx formatına çevirir.
        /// </summary>
        internal static string? NormalizeTurkishPhone(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;

            var digits = new string(raw.Where(char.IsDigit).ToArray());
            if (digits.Length == 10 && digits.StartsWith('5'))
            {
                return "90" + digits;
            }

            if (digits.Length == 11 && digits.StartsWith("05"))
            {
                return "9" + digits;
            }

            if (digits.Length == 12 && digits.StartsWith("905"))
            {
                return digits;
            }

            // Uluslararası / farklı uzunlukta geçerli numara gelirse temiz rakamları döndür
            return digits.Length >= 10 ? digits : null;
        }

        private static string MaskPhone(string phone)
        {
            if (phone.Length <= 4) return "****";
            return new string('*', phone.Length - 4) + phone[^4..];
        }

        public void Dispose()
        {
            _httpClient.Dispose();
        }
    }
}
