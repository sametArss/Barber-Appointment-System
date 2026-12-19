using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace BarberBooking.Business.Payments
{
    /// <summary>
    /// iyzico Checkout Form (IYZWSv2 HMAC-SHA256 imza protokolü) ödeme entegrasyonu.
    /// Yalnızca işletmelerin aylık/yıllık SaaS abonelik ödemelerini tahsil etmek için kullanılır.
    /// Payment:Provider=Iyzico ve Payment:ApiKey + Payment:SecretKey tanımlandığında otomatik devreye girer.
    /// </summary>
    public sealed class IyzicoPaymentGateway : IPaymentGateway, IDisposable
    {
        private readonly HttpClient _httpClient;
        private readonly string _apiKey;
        private readonly string _secretKey;
        private readonly ILogger<IyzicoPaymentGateway> _logger;

        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        public bool IsLivePaymentEnabled => true;

        public IyzicoPaymentGateway(IConfiguration configuration, ILogger<IyzicoPaymentGateway> logger)
        {
            _logger = logger;

            _apiKey = configuration["Payment:ApiKey"]?.Trim()
                ?? throw new InvalidOperationException("Payment:ApiKey ayarı iyzico için zorunludur.");

            _secretKey = configuration["Payment:SecretKey"]?.Trim()
                ?? throw new InvalidOperationException("Payment:SecretKey ayarı iyzico için zorunludur.");

            var baseUrl = configuration["Payment:BaseUrl"]?.Trim();
            if (string.IsNullOrWhiteSpace(baseUrl))
            {
                // Varsayılan sandbox adresi; canlıda https://api.iyzipay.com verilir
                baseUrl = "https://sandbox-api.iyzipay.com";
            }

            var handler = new SocketsHttpHandler
            {
                PooledConnectionLifetime = TimeSpan.FromMinutes(2)
            };

            _httpClient = new HttpClient(handler)
            {
                BaseAddress = new Uri(baseUrl.TrimEnd('/')),
                Timeout = TimeSpan.FromSeconds(25)
            };
        }

        public async Task<PaymentCheckoutInitResult> InitializeCheckoutAsync(
            PaymentCheckoutRequest request,
            CancellationToken cancellationToken = default)
        {
            const string uriPath = "/payment/iyzipos/checkoutform/initialize/auth/ecom";
            var priceStr = request.Price.ToString("0.00", CultureInfo.InvariantCulture);
            var safePhone = NormalizePhoneForIyzico(request.BuyerPhone);
            var safeFirstName = string.IsNullOrWhiteSpace(request.BuyerFirstName) ? "İşletme" : request.BuyerFirstName.Trim();
            var safeLastName = string.IsNullOrWhiteSpace(request.BuyerLastName) ? "Sahibi" : request.BuyerLastName.Trim();
            var safeCity = string.IsNullOrWhiteSpace(request.BuyerCity) ? "Istanbul" : request.BuyerCity.Trim();
            var safeAddress = string.IsNullOrWhiteSpace(request.BuyerAddress) ? "Turkiye" : request.BuyerAddress.Trim();

            var payload = new
            {
                locale = "tr",
                conversationId = request.ConversationId,
                price = priceStr,
                paidPrice = priceStr,
                currency = request.Currency,
                basketId = request.BasketId,
                paymentGroup = "SUBSCRIPTION",
                callbackUrl = request.CallbackUrl,
                enabledInstallments = new[] { 1, 2, 3, 6 },
                buyer = new
                {
                    id = request.BuyerId,
                    name = safeFirstName,
                    surname = safeLastName,
                    gsmNumber = safePhone,
                    email = request.BuyerEmail,
                    identityNumber = "11111111111",
                    registrationAddress = safeAddress,
                    ip = string.IsNullOrWhiteSpace(request.BuyerIp) ? "127.0.0.1" : request.BuyerIp,
                    city = safeCity,
                    country = "Turkey"
                },
                billingAddress = new
                {
                    contactName = $"{safeFirstName} {safeLastName}".Trim(),
                    city = safeCity,
                    country = "Turkey",
                    address = safeAddress
                },
                basketItems = new[]
                {
                    new
                    {
                        id = request.ItemId,
                        name = request.ItemName,
                        category1 = "SaaS Abonelik",
                        itemType = "VIRTUAL",
                        price = priceStr
                    }
                }
            };

            try
            {
                using var doc = await SendSignedPostAsync(uriPath, payload, cancellationToken);
                var root = doc.RootElement;
                var status = root.TryGetProperty("status", out var sProp) ? sProp.GetString() : null;

                if (string.Equals(status, "success", StringComparison.OrdinalIgnoreCase))
                {
                    return new PaymentCheckoutInitResult
                    {
                        Success = true,
                        Token = root.TryGetProperty("token", out var tProp) ? tProp.GetString() : null,
                        PaymentPageUrl = root.TryGetProperty("paymentPageUrl", out var uProp) ? uProp.GetString() : null
                    };
                }

                var errorMsg = root.TryGetProperty("errorMessage", out var eProp)
                    ? eProp.GetString()
                    : "iyzico ödeme oturumu başlatılamadı.";

                _logger.LogWarning("iyzico checkout init başarısız: {ErrorMessage}", errorMsg);
                return new PaymentCheckoutInitResult
                {
                    Success = false,
                    ErrorMessage = errorMsg
                };
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
            {
                _logger.LogError(ex, "iyzico checkout init isteği sırasında hata oluştu.");
                return new PaymentCheckoutInitResult
                {
                    Success = false,
                    ErrorMessage = "Ödeme servisine şu anda ulaşılamıyor. Lütfen tekrar deneyin."
                };
            }
        }

        public async Task<PaymentVerificationResult> RetrieveCheckoutResultAsync(
            string token,
            string? conversationId = null,
            CancellationToken cancellationToken = default)
        {
            const string uriPath = "/payment/iyzipos/checkoutform/auth/ecom/detail";
            var payload = new
            {
                locale = "tr",
                conversationId = conversationId ?? Guid.NewGuid().ToString("N"),
                token = token
            };

            try
            {
                using var doc = await SendSignedPostAsync(uriPath, payload, cancellationToken);
                var root = doc.RootElement;
                var status = root.TryGetProperty("status", out var sProp) ? sProp.GetString() : null;
                var paymentStatus = root.TryGetProperty("paymentStatus", out var psProp) ? psProp.GetString() : null;

                if (string.Equals(status, "success", StringComparison.OrdinalIgnoreCase) &&
                    string.Equals(paymentStatus, "SUCCESS", StringComparison.OrdinalIgnoreCase))
                {
                    decimal paidPrice = 0;
                    if (root.TryGetProperty("paidPrice", out var ppProp))
                    {
                        if (ppProp.ValueKind == JsonValueKind.Number)
                        {
                            paidPrice = ppProp.GetDecimal();
                        }
                        else if (ppProp.ValueKind == JsonValueKind.String)
                        {
                            decimal.TryParse(ppProp.GetString(), NumberStyles.Any, CultureInfo.InvariantCulture, out paidPrice);
                        }
                    }

                    return new PaymentVerificationResult
                    {
                        IsPaid = true,
                        PaymentId = root.TryGetProperty("paymentId", out var pidProp) ? pidProp.GetString() : null,
                        ConversationId = root.TryGetProperty("conversationId", out var cidProp) ? cidProp.GetString() : null,
                        PaidPrice = paidPrice
                    };
                }

                var errorMsg = root.TryGetProperty("errorMessage", out var eProp)
                    ? eProp.GetString()
                    : "Ödeme onaylanmadı.";

                return new PaymentVerificationResult
                {
                    IsPaid = false,
                    ErrorMessage = errorMsg
                };
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
            {
                _logger.LogError(ex, "iyzico checkout doğrulama isteği sırasında hata oluştu.");
                return new PaymentVerificationResult
                {
                    IsPaid = false,
                    ErrorMessage = "Ödeme doğrulaması sırasında bağlantı hatası oluştu."
                };
            }
        }

        private async Task<JsonDocument> SendSignedPostAsync(string uriPath, object payload, CancellationToken cancellationToken)
        {
            var bodyJson = JsonSerializer.Serialize(payload, JsonOptions);
            var randomKey = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds().ToString(CultureInfo.InvariantCulture) +
                            Guid.NewGuid().ToString("N")[..8];

            var signature = ComputeIyzicoV2Signature(randomKey, uriPath, bodyJson);
            var authRaw = $"apiKey:{_apiKey}&randomKey:{randomKey}&signature:{signature}";
            var authHeader = "IYZWSv2 " + Convert.ToBase64String(Encoding.UTF8.GetBytes(authRaw));

            using var httpRequest = new HttpRequestMessage(HttpMethod.Post, uriPath)
            {
                Content = new StringContent(bodyJson, Encoding.UTF8, "application/json")
            };
            httpRequest.Headers.TryAddWithoutValidation("Authorization", authHeader);
            httpRequest.Headers.TryAddWithoutValidation("x-iyzi-rnd", randomKey);

            using var response = await _httpClient.SendAsync(httpRequest, cancellationToken);
            var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

            if (string.IsNullOrWhiteSpace(responseBody))
            {
                throw new HttpRequestException($"iyzico boş yanıt döndü (HTTP {(int)response.StatusCode}).");
            }

            return JsonDocument.Parse(responseBody);
        }

        private string ComputeIyzicoV2Signature(string randomKey, string uriPath, string requestBody)
        {
            var dataToSign = randomKey + uriPath + requestBody;
            using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(_secretKey));
            var hashBytes = hmac.ComputeHash(Encoding.UTF8.GetBytes(dataToSign));
            return Convert.ToHexString(hashBytes).ToLowerInvariant();
        }

        private static string NormalizePhoneForIyzico(string? phone)
        {
            if (string.IsNullOrWhiteSpace(phone)) return "+905000000000";
            var digits = new string(phone.Where(char.IsDigit).ToArray());
            if (digits.Length == 10 && digits.StartsWith('5')) return "+90" + digits;
            if (digits.Length == 11 && digits.StartsWith("05")) return "+9" + digits;
            if (digits.Length == 12 && digits.StartsWith("905")) return "+" + digits;
            return digits.Length >= 10 ? "+" + digits : "+905000000000";
        }

        public void Dispose()
        {
            _httpClient.Dispose();
        }
    }
}
