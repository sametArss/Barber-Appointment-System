using System.Text.RegularExpressions;

namespace BarberBooking.Business.Helpers
{
    public static class SocialLinkSanitizer
    {
        private static readonly Regex InstagramHandleRegex = new(@"^@?([a-zA-Z0-9._]{1,30})$", RegexOptions.Compiled);
        private static readonly HashSet<string> AllowedInstagramHosts = new(StringComparer.OrdinalIgnoreCase)
        {
            "instagram.com",
            "www.instagram.com"
        };
        private static readonly HashSet<string> AllowedFacebookHosts = new(StringComparer.OrdinalIgnoreCase)
        {
            "facebook.com",
            "www.facebook.com",
            "m.facebook.com",
            "fb.com",
            "www.fb.com"
        };

        public static (bool IsValid, string? Normalized, string? Error) SanitizeInstagram(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return (true, null, null);
            var trimmed = raw.Trim();

            if (trimmed.Length > 250)
                return (false, null, "Instagram bağlantısı en fazla 250 karakter olabilir.");

            // Kullanıcı yalnızca @kullaniciadi veya kullaniciadi yazdıysa otomatik güvenli URL'ye çevir
            if (!trimmed.Contains("://") && !trimmed.Contains('/'))
            {
                var match = InstagramHandleRegex.Match(trimmed);
                if (match.Success)
                {
                    return (true, $"https://instagram.com/{match.Groups[1].Value}", null);
                }
                return (false, null, "Geçersiz Instagram kullanıcı adı veya bağlantısı.");
            }

            if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) ||
                !uri.Scheme.Equals(Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase) ||
                !AllowedInstagramHosts.Contains(uri.Host))
            {
                return (false, null, "Instagram bağlantısı yalnızca güvenli https://instagram.com/... adresine izin verir.");
            }

            return (true, uri.AbsoluteUri, null);
        }

        public static (bool IsValid, string? Normalized, string? Error) SanitizeFacebook(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return (true, null, null);
            var trimmed = raw.Trim();

            if (trimmed.Length > 250)
                return (false, null, "Facebook bağlantısı en fazla 250 karakter olabilir.");

            if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) ||
                !uri.Scheme.Equals(Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase) ||
                !AllowedFacebookHosts.Contains(uri.Host))
            {
                return (false, null, "Facebook bağlantısı yalnızca güvenli https://facebook.com/... adresine izin verir.");
            }

            return (true, uri.AbsoluteUri, null);
        }

        public static (bool IsValid, string? Normalized, string? Error) SanitizeWhatsAppPhone(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return (true, null, null);

            // Yalnızca rakamları al (phishing/URL enjeksiyonunu tamamen engeller)
            var digits = Regex.Replace(raw, @"[^\d]", string.Empty);

            // Türkiye formatı normalizasyonu: 05xxxxxxxxx -> 905xxxxxxxxx, 5xxxxxxxxx -> 905xxxxxxxxx
            if (digits.Length == 11 && digits.StartsWith("0"))
            {
                digits = "90" + digits[1..];
            }
            else if (digits.Length == 10 && digits.StartsWith("5"))
            {
                digits = "90" + digits;
            }

            if (digits.Length < 10 || digits.Length > 15)
            {
                return (false, null, "WhatsApp numarası geçerli bir telefon numarası olmalıdır (örn: 05XX XXX XX XX).");
            }

            return (true, digits, null);
        }
    }
}
