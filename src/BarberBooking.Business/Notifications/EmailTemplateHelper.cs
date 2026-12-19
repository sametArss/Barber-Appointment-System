using System.Net;

namespace BarberBooking.Business.Notifications
{
    /// <summary>
    /// MakasStudio editoryal minimalizm tasarım diline uygun, HTML-encoded güvenli e-posta şablonu üretir.
    /// </summary>
    internal static class EmailTemplateHelper
    {
        public static string BuildHtml(string subject, string plainTextBody)
        {
            var safeSubject = WebUtility.HtmlEncode(subject);
            var safeBody = WebUtility.HtmlEncode(plainTextBody)
                .Replace("\r\n", "<br/>")
                .Replace("\n", "<br/>");

            return $$"""
                <!DOCTYPE html>
                <html lang="tr">
                <head>
                  <meta charset="utf-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>{{safeSubject}}</title>
                </head>
                <body style="margin:0;padding:0;background-color:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181B;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F6;padding:32px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E4E4E7;border-radius:12px;overflow:hidden;">
                          <tr>
                            <td style="padding:24px 28px;border-bottom:1px solid #E4E4E7;">
                              <span style="font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#18181B;">Makas</span><span style="font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#C87D55;">Studio</span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:28px;">
                              <h1 style="margin:0 0 14px 0;font-size:20px;line-height:1.3;font-weight:600;color:#18181B;">{{safeSubject}}</h1>
                              <p style="margin:0;font-size:15px;line-height:1.65;color:#3F3F46;">{{safeBody}}</p>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:18px 28px;background-color:#FAF9F6;border-top:1px solid #E4E4E7;font-size:12px;color:#71717A;">
                              Bu e-posta MakasStudio bildirim sistemi tarafından otomatik gönderilmiştir.
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """;
        }
    }
}
