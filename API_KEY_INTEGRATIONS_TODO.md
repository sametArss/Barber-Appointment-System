# BarberBooking — Dış Servisler & API Key Entegrasyon Planı

> Bu dosya, gerçek hesap/API anahtarı gerektirdiği için canlıya çıkış öncesinde sağlayıcı seçimiyle eklenecek dış entegrasyonları ve teknik entegrasyon noktalarını eksiksiz listeler.

---

## 1. Ödeme Altyapısı (Abonelik Satışı — P0 Ticari Canlı)
**Önerilen Sağlayıcılar (TR):** iyzico (Checkout Form / Subscription API) veya PayTR; uluslararası için Stripe.

* **Gerekli Ortam Değişkenleri (`.env`):**
  * `Payment__Provider=iyzico` (veya `paytr` / `stripe`)
  * `Payment__ApiKey=...`
  * `Payment__SecretKey=...`
  * `Payment__WebhookSecret=...`
  * `Payment__BaseUrl=https://api.iyzipay.com`
* **Kodda Değişecek Yerler:**
  * `BarberBooking.Business/Payments/IPaymentGateway.cs` oluştur.
  * `SubscriptionManager.SubscribeAsync` (`src/BarberBooking.Business/Services/SubscriptionManager.cs`) — doğrudan `Status = Active` yapmak yerine ödeme checkout oturumu başlat; webhook doğrulaması (`POST /api/payments/webhook`) geldiğinde `BusinessSubscription.Status = Active` yap ve fatura kaydı oluştur.
  * `frontend/src/pages/admin/AdminSubscriptionPage.tsx` — aylık/yıllık dönem seçimi, ödeme checkout yönlendirmesi ve fatura geçmişi ekle.

---

## 2. Gerçek E-posta Sağlayıcısı (Şifre Sıfırlama, Hatırlatma & Doğrulama)
**Önerilen Sağlayıcılar:** Resend (kolay API + yüksek teslimat), Postmark, Amazon SES veya SMTP.

* **Hazır Altyapı:** `IEmailSender` (`src/BarberBooking.Business/Notifications/IEmailSender.cs`) arayüzü ve `AuthManager.ForgotPasswordAsync` + `NotificationManager` + `AppointmentReminderProcessor` bağlantıları hazır.
* **Gerekli Ortam Değişkenleri:**
  * `Email__Provider=Resend` (veya `Smtp`)
  * `Email__ApiKey=...` (veya `Email__Host`, `Email__Port`, `Email__Username`, `Email__Password`)
  * `Email__FromAddress=bildirim@barberbooking.com`
  * `Email__FromName=BarberBooking`
* **Kodda Değişecek Yerler:**
  * `NullEmailSender` yerine `ResendEmailSender` / `SmtpEmailSender` yaz ve `src/BarberBooking.Business/DependencyInjection.cs` içinde register et.
  * E-posta doğrulama (`User.IsEmailVerified`) akışı için kayıt sonrası Redis TTL'li doğrulama linki gönder.

---

## 3. Gerçek SMS Sağlayıcısı (Randevu Hatırlatma & OTP)
**Önerilen Sağlayıcılar (TR):** Netgsm, İleti Merkezi veya Mutlucell.

* **Hazır Altyapı:** `ISmsSender` (`src/BarberBooking.Business/Notifications/ISmsSender.cs`) arayüzü ve `AppointmentReminderProcessor` → `INotificationService` yönlendirmesi hazır.
* **Gerekli Ortam Değişkenleri:**
  * `Sms__Provider=Netgsm`
  * `Sms__UserCode=...`
  * `Sms__Password=...`
  * `Sms__MsgHeader=BARBERBOOK`
* **Kodda Değişecek Yerler:**
  * `NullSmsSender` yerine `NetgsmSmsSender` yaz ve `DependencyInjection.cs` içinde register et.
  * `NotificationManager` içinde SMS gönderimi öncesi işletmenin aktif planında `HasSmsNotification == true` kontrolü ekle.

---

## 4. Object Storage & CDN (Salon Fotoğrafları — Çoklu Sunucu Ölçekleme)
**Önerilen Sağlayıcılar:** Cloudflare R2 (egress ücretsiz, S3 uyumlu) veya AWS S3 / MinIO.

* **Hazır Altyapı:** `IFileStorageService` arayüzü ve `MediaManager` (ImageSharp WebP dönüşümü + EXIF temizleme + magic-bytes doğrulama) hazır.
* **Gerekli Ortam Değişkenleri:**
  * `Storage__Provider=S3`
  * `Storage__Endpoint=https://<account_id>.r2.cloudflarestorage.com`
  * `Storage__Bucket=barberbooking-media`
  * `Storage__AccessKey=...`
  * `Storage__SecretKey=...`
  * `Storage__PublicBaseUrl=https://cdn.barberbooking.com`
* **Kodda Değişecek Yerler:**
  * `AWSSDK.S3` paketi ile `S3FileStorageService : IFileStorageService` yazıp `LocalFileStorageService` yerine register et.

---

## 5. Google OAuth & Production Domain / TLS
* **Google Cloud Console:** OAuth 2.0 Web Client ID oluşturup `.env` içine `GOOGLE_CLIENT_ID` olarak gir (Authorized JavaScript Origins'e canlı domainini ekle).
* **SSL / HTTPS Sertifikası:** Cloudflare Proxy veya Nginx + Certbot (Let's Encrypt) ile 443 portunda TLS termination aç.
* **Production Secret'ları:** `.env.example` dosyasını `.env` olarak kopyala, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET_KEY` (32+ karakter rastgele) ve `INITIAL_ADMIN_PASSWORD` değerlerini güçlü şifrelerle doldur; `appsettings.json` içindeki lokal geliştirme şifrelerini canlı ortamda env değişkenleriyle override et.
* **Merkezi Loglama & Hata İzleme (Opsiyonel Öneri):** Backend için Seq / Grafana Loki + Frontend için Sentry (`VITE_SENTRY_DSN`).
