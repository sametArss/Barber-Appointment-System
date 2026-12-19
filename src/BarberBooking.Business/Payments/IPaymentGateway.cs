namespace BarberBooking.Business.Payments
{
    public interface IPaymentGateway
    {
        /// <summary>
        /// Gerçek ödeme sağlayıcısı (iyzico vb.) yapılandırılmış ve aktifse true döner.
        /// False olduğunda (lokal/dev ortamı) abonelik ödemesiz doğrudan aktifleştirilir.
        /// </summary>
        bool IsLivePaymentEnabled { get; }

        Task<PaymentCheckoutInitResult> InitializeCheckoutAsync(
            PaymentCheckoutRequest request,
            CancellationToken cancellationToken = default);

        Task<PaymentVerificationResult> RetrieveCheckoutResultAsync(
            string token,
            string? conversationId = null,
            CancellationToken cancellationToken = default);
    }

    public sealed class PaymentCheckoutRequest
    {
        public string ConversationId { get; set; } = string.Empty;
        public string BasketId { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public string Currency { get; set; } = "TRY";
        public string CallbackUrl { get; set; } = string.Empty;
        public string ItemId { get; set; } = string.Empty;
        public string ItemName { get; set; } = string.Empty;
        public string BuyerId { get; set; } = string.Empty;
        public string BuyerFirstName { get; set; } = string.Empty;
        public string BuyerLastName { get; set; } = string.Empty;
        public string BuyerEmail { get; set; } = string.Empty;
        public string BuyerPhone { get; set; } = string.Empty;
        public string BuyerCity { get; set; } = "Istanbul";
        public string BuyerAddress { get; set; } = "Turkiye";
        public string BuyerIp { get; set; } = "127.0.0.1";
    }

    public sealed class PaymentCheckoutInitResult
    {
        public bool Success { get; set; }
        public string? Token { get; set; }
        public string? PaymentPageUrl { get; set; }
        public string? ErrorMessage { get; set; }
    }

    public sealed class PaymentVerificationResult
    {
        public bool IsPaid { get; set; }
        public string? PaymentId { get; set; }
        public string? ConversationId { get; set; }
        public decimal PaidPrice { get; set; }
        public string? ErrorMessage { get; set; }
    }

    public sealed class NullPaymentGateway : IPaymentGateway
    {
        public bool IsLivePaymentEnabled => false;

        public Task<PaymentCheckoutInitResult> InitializeCheckoutAsync(
            PaymentCheckoutRequest request,
            CancellationToken cancellationToken = default)
        {
            return Task.FromResult(new PaymentCheckoutInitResult
            {
                Success = false,
                ErrorMessage = "Ödeme sağlayıcısı yapılandırılmamış."
            });
        }

        public Task<PaymentVerificationResult> RetrieveCheckoutResultAsync(
            string token,
            string? conversationId = null,
            CancellationToken cancellationToken = default)
        {
            return Task.FromResult(new PaymentVerificationResult
            {
                IsPaid = false,
                ErrorMessage = "Ödeme sağlayıcısı yapılandırılmamış."
            });
        }
    }
}
