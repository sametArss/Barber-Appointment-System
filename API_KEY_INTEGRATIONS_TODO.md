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

## 4. Object Storage & CDN (Salon Fotoğrafları — Sistem %100 Hazır, Sadece Anahtar Girilecek)
**Önerilen Sağlayıcılar:** Cloudflare R2 (egress ücretsiz, S3 uyumlu) veya AWS S3 / MinIO.

* **Hazır Kod Noktaları (Dokunmana gerek yok):**
  * Backend: `IFileStorageService`, `LocalFileStorageService`, **`S3FileStorageService`** (`AWSSDK.S3`, Cloudflare R2 `DisablePayloadSigning` + `Cache-Control: immutable` uyumlu), `MediaManager` (ImageSharp WebP dönüşümü + EXIF temizleme + magic-bytes doğrulama) ve `DependencyInjection.cs` içinde `Storage:Provider=S3` otomatik geçişi hazır.
  * Frontend: `HomePage.tsx` (16:10 kapak fotoğrafı), `ExplorePage.tsx`, `BranchHeroSection.tsx` (galeri + lightbox), `AdminBranchesPage.tsx` (fotoğraf yükleme/kapak seçme/silme) ve `resolveMediaUrl()` (hem `/uploads/...` hem `https://cdn...` tam URL destekli) hazır.
  * Docker: `docker-compose.prod.yml` ve `.env.example` içinde `STORAGE_*` değişkenleri tanımlı.
* **Senin Dolduracağın Adımlar (`.env`):**
  ```env
  STORAGE_PROVIDER=S3
  STORAGE_ENDPOINT=https://<account_id>.r2.cloudflarestorage.com
  STORAGE_REGION=auto
  STORAGE_BUCKET=makasstudio-media
  STORAGE_ACCESS_KEY=...
  STORAGE_SECRET_KEY=...
  STORAGE_PUBLIC_BASE_URL=https://cdn.makasstudio.com
  ```
  *(Bu değerler boş bırakıldığında sistem yerel disk `/uploads` ile kesintisiz çalışmaya devam eder.)*

---

## 5. Google OAuth & Production Domain / TLS

### A. Google ile Giriş (Sistem %100 Hazır — Sadece Client ID Girilecek)
> **Neden Docker'da şu an görünmüyor?** `GoogleSignInButton.tsx` production build'de (`npm run build`) `VITE_GOOGLE_CLIENT_ID` boşsa son kullanıcıya bozuk buton göstermemek için kendini gizler (`return null`). Aşağıdaki tek değeri girdiğinde hem **Giriş Yap** (`/login`) hem **Kayıt Ol** (`/register`) ekranında otomatik aktif olur.

* **Hazır Kod Noktaları (Dokunmana gerek yok):**
  * Backend: `POST /api/auth/google` (`src/BarberBooking.API/Controllers/AuthController.cs`), `AuthManager.LoginWithGoogleAsync` (`GoogleJsonWebSignature.ValidateAsync`, `EmailVerified`, `GoogleSubjectId` koruması, `SystemAdmin` engeli) ve `GoogleAuthSettings.cs`.
  * Frontend: `frontend/src/main.tsx` (`GoogleOAuthProvider`), `frontend/src/components/auth/GoogleSignInButton.tsx`, `LoginPage.tsx` ve `RegisterPage.tsx`.
  * Docker: `docker-compose.yml` ve `docker-compose.prod.yml` (`GoogleAuth__ClientId=${GOOGLE_CLIENT_ID:-}` ve `VITE_GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID:-}`).
* **Senin Dolduracağın Adımlar:**
  1. **Google Cloud Console** → *APIs & Services* → *Credentials* → *Create Credentials* → *OAuth client ID* → *Web application*.
  2. **Authorized JavaScript origins** listesine şunları ekle:
     * Lokal test için: `http://localhost:3000` ve `http://localhost:5173`
     * Canlı ortam için: `https://makasstudio.com` (kendi canlı domainin)
  3. Oluşan Client ID'yi (`xxxx.apps.googleusercontent.com`) root dizindeki **`.env`** dosyasına yaz:
     ```env
     GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
     ```
     *(Eğer `cd frontend && npm run dev` ile lokal çalışıyorsan `frontend/.env` içine de `VITE_GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com` ekle.)*
  4. Docker imajını yeniden derle (Vite `VITE_*` değişkenini build anında gömer):
     ```powershell
     docker compose build barberbooking-web
     docker compose up -d
     ```

### B. SSL / HTTPS, Production Secret'ları & İzleme
* **SSL / HTTPS Sertifikası:** Cloudflare Proxy (Full Strict) veya sunucuda Nginx + Certbot (Let's Encrypt) ile `443` portunda TLS termination aç.
* **Production Secret'ları (`.env`):** `.env.example` dosyasını `.env` olarak kopyalayıp şu alanları doldur:
  * `POSTGRES_PASSWORD` (güçlü DB şifresi)
  * `REDIS_PASSWORD` (güçlü Redis şifresi)
  * `JWT_SECRET_KEY` (en az 32 karakter kriptografik rastgele — `openssl rand -base64 48`)
  * `CORS_ORIGIN_0` (`https://makasstudio.com`)
  * `INITIAL_ADMIN_EMAIL` & `INITIAL_ADMIN_PASSWORD` (canlıdaki ilk `SystemAdmin` hesabı)
  * `appsettings.json` içindeki `AllowedHosts` değerini canlı domaininle sınırla.
* **Merkezi Loglama & Hata İzleme (Opsiyonel Öneri):** Backend için Seq / Grafana Loki + Frontend için Sentry (`VITE_SENTRY_DSN`).
