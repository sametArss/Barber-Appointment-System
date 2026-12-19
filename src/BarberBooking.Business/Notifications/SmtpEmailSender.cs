using System.Net;
using System.Net.Mail;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace BarberBooking.Business.Notifications
{
    /// <summary>
    /// Standart SMTP (Gmail App Password, Brevo, Amazon SES SMTP, kurumsal mail vb.) ile e-posta gönderir.
    /// Email:Provider=Smtp ve Email:Host tanımlandığında otomatik devreye girer.
    /// </summary>
    public sealed class SmtpEmailSender : IEmailSender
    {
        private readonly string _host;
        private readonly int _port;
        private readonly string? _username;
        private readonly string? _password;
        private readonly bool _enableSsl;
        private readonly string _fromAddress;
        private readonly string _fromName;
        private readonly ILogger<SmtpEmailSender> _logger;

        public SmtpEmailSender(IConfiguration configuration, ILogger<SmtpEmailSender> logger)
        {
            _logger = logger;

            _host = configuration["Email:Host"]?.Trim()
                ?? throw new InvalidOperationException("Email:Host ayarı SMTP sağlayıcısı için zorunludur.");

            _port = int.TryParse(configuration["Email:Port"], out var parsedPort) && parsedPort > 0
                ? parsedPort
                : 587;

            _username = configuration["Email:Username"]?.Trim();
            _password = configuration["Email:Password"];
            _enableSsl = !bool.TryParse(configuration["Email:EnableSsl"], out var parsedSsl) || parsedSsl;

            _fromAddress = configuration["Email:FromAddress"]?.Trim()
                ?? _username
                ?? "bildirim@makasstudio.com";

            _fromName = configuration["Email:FromName"]?.Trim() ?? "MakasStudio";
        }

        public async Task SendEmailAsync(string toEmail, string subject, string body, CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(toEmail)) return;

            try
            {
                using var message = new MailMessage
                {
                    From = new MailAddress(_fromAddress, _fromName, Encoding.UTF8),
                    Subject = subject,
                    SubjectEncoding = Encoding.UTF8,
                    Body = EmailTemplateHelper.BuildHtml(subject, body),
                    BodyEncoding = Encoding.UTF8,
                    IsBodyHtml = true
                };
                message.To.Add(new MailAddress(toEmail.Trim()));

                using var client = new SmtpClient(_host, _port)
                {
                    EnableSsl = _enableSsl,
                    DeliveryMethod = SmtpDeliveryMethod.Network,
                    Timeout = 15000
                };

                if (!string.IsNullOrWhiteSpace(_username) && !string.IsNullOrWhiteSpace(_password))
                {
                    client.UseDefaultCredentials = false;
                    client.Credentials = new NetworkCredential(_username, _password);
                }

                await client.SendMailAsync(message, cancellationToken);
            }
            catch (Exception ex) when (ex is SmtpException or InvalidOperationException)
            {
                _logger.LogWarning(ex, "SMTP e-posta gönderimi başarısız oldu. Host={Host}, To={To}", _host, toEmail);
            }
        }
    }
}
