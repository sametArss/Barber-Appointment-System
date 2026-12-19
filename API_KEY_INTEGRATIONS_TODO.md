# BarberBooking — Dış Servisler & API Key Entegrasyon Planı

> Bu dosya, gerçek hesap/API anahtarı gerektirdiği için canlıya çıkış öncesinde sağlayıcı seçimiyle eklenecek dış entegrasyonları ve teknik entegrasyon noktalarını eksiksiz listeler.

---

## 1. Ödeme Altyapısı (İşletme SaaS Abonelikleri — Sistem %100 Hazır, Sadece iyzico Anahtarı Girilecek)
**İş Modeli:** Müşteriler randevu ücretini doğrudan salonda öder; online tahsilat **yalnızca işletmelerin aylık/yıllık MakasStudio abonelik paketleri** için yapılır.
**Sağlayıcı:** **iyzico** (Checkout Form / 3D Secure — `IYZWSv2` HMAC-SHA256).

* **Hazır Kod Noktaları (Dokunmana gerek yok):**
  * Backend: `IPaymentGateway`, `NullPaymentGateway`, `IyzicoPaymentGateway` (`src/BarberBooking.Business/Payments/`), `SubscriptionManager.SubscribeAsync` (Redis 30 dk TTL'li pending checkout oturumu) ve `POST /api/subscriptions/iyzico-callback` (`SubscriptionsController.cs` — iyzico'ya sunucudan ödeme tutarı + `SUCCESS` doğrulaması, replay koruması ve otomatik plan aktivasyonu).
  * Frontend: `AdminSubscriptionPage.tsx` (Aylık/Yıllık dönem seçici, SMS özelliği gösterimi, iyzico ödeme sayfasına otomatik yönlendirme ve dönüşte `?payment=success|failed` bildirimleri).
  * `DependencyInjection.cs`: `Payment:Provider=Iyzico` ve `ApiKey`+`SecretKey` doluysa `IyzicoPaymentGateway`, boşsa `NullPaymentGateway` (lokal/demo direkt geçiş) otomatik devreye girer.
* **Senin Dolduracağın Adımlar (`.env`):**
  1. Önce test için [sandbox-merchant.iyzipay.com](https://sandbox-merchant.iyzipay.com) (canlıda [merchant.iyzipay.com](https://merchant.iyzipay.com)) üzerinden üye işyeri hesabı aç → **Ayarlar → Üye İşyeri Ayarları** bölümünden **API Anahtarı** ve **Güvenlik Anahtarı** (Secret Key) değerlerini kopyala.
  2. `.env` dosyasına yapıştır:
     ```env
     PAYMENT_PROVIDER=Iyzico
     PAYMENT_IYZICO_API_KEY=sandbox-xxxxxxxx
     PAYMENT_IYZICO_SECRET_KEY=sandbox-yyyyyyyy
     PAYMENT_IYZICO_BASE_URL=https://sandbox-api.iyzipay.com
     PAYMENT_CALLBACK_BASE_URL=https://makasstudio.com
     PAYMENT_FRONTEND_BASE_URL=https://makasstudio.com
     ```
     *(Canlıya geçerken `PAYMENT_IYZICO_BASE_URL` değerini `https://api.iyzipay.com` yapıp canlı API/Secret Key'lerini girmen yeterli.)*

---

## 2. Gerçek E-posta Sağlayıcısı (Şifre Sıfırlama, Hatırlatma & Bildirimler — Sistem %100 Hazır, Sadece Anahtar Girilecek)
**Önerilen Sağlayıcılar:** Resend (en kolay API + aylık 3.000 ücretsiz mail) veya herhangi bir SMTP sunucusu (Gmail App Password, Brevo, Amazon SES, Yandex, kurumsal mail).

* **Hazır Kod Noktaları (Dokunmana gerek yok):**
  * `ResendEmailSender` (`src/BarberBooking.Business/Notifications/ResendEmailSender.cs`), `SmtpEmailSender` (`SmtpEmailSender.cs`), MakasStudio HTML şablonu (`EmailTemplateHelper.cs`), `AuthManager.ForgotPasswordAsync`, `NotificationManager` ve `AppointmentReminderProcessor` bağlantıları hazır.
  * `DependencyInjection.cs` içinde `Email:Provider` değerine göre (`Resend` → `ResendEmailSender`, `Smtp` → `SmtpEmailSender`, boş/`None` → `NullEmailSender`) otomatik geçiş yapılır.
* **Senin Dolduracağın Adımlar (`.env`):**
  * **Seçenek A — Resend (Önerilen):**
    1. [resend.com](https://resend.com) üzerinden ücretsiz hesap aç → *Domains* kısmında domainini (`makasstudio.com`) DNS kayıtlarıyla doğrula → *API Keys* kısmından bir API Key (`re_...`) oluştur.
    2. `.env` dosyasına yapıştır:
       ```env
       EMAIL_PROVIDER=Resend
       EMAIL_API_KEY=re_xxxxxxxxxxxx
       EMAIL_FROM_ADDRESS=bildirim@makasstudio.com
       EMAIL_FROM_NAME=MakasStudio
       ```
  * **Seçenek B — SMTP (Gmail / Brevo / Kurumsal Mail):**
    ```env
    EMAIL_PROVIDER=Smtp
    EMAIL_SMTP_HOST=smtp.gmail.com
    EMAIL_SMTP_PORT=587
    EMAIL_SMTP_USERNAME=seninmailin@gmail.com
    EMAIL_SMTP_PASSWORD=uygulama_sifresi
    EMAIL_SMTP_ENABLE_SSL=true
    EMAIL_FROM_ADDRESS=seninmailin@gmail.com
    EMAIL_FROM_NAME=MakasStudio
    ```

---

## 3. Gerçek SMS Sağlayıcısı (Randevu Hatırlatma & Bildirimler — Sistem %100 Hazır, Sadece Anahtar Girilecek)
**Önerilen Sağlayıcı (TR):** Netgsm (Türkiye'de en yaygın, kurumsal başlık onaylı, REST v2 JSON API).

* **Hazır Kod Noktaları (Dokunmana gerek yok):**
  * `NetgsmSmsSender` (`src/BarberBooking.Business/Notifications/NetgsmSmsSender.cs`): Netgsm REST v2 API (`https://api.netgsm.com.tr/sms/rest/v2/send`), otomatik TR telefon numarası normalizasyonu (`+90 / 05xx / 5xx` → `905xxxxxxxxx`) ve Türkçe karakter (`encoding: "TR"`) desteği hazır.
  * `NotificationManager`: SMS göndermeden önce işletmenin aktif abonelik planında `HasSmsNotification == true` yetkisini otomatik kontrol eder (SMS paketi olmayan işletmelere ekstra maliyet çıkarmaz).
  * `DependencyInjection.cs`: `Sms:Provider=Netgsm` ve bilgiler doluysa `NetgsmSmsSender`, boşsa `NullSmsSender` devreye girer.
* **Senin Dolduracağın Adımlar (`.env`):**
  1. [netgsm.com.tr](https://www.netgsm.com.tr) üzerinden kurumsal hesap aç → SMS Başlığı (Originator / `MsgHeader`, örn: `MAKASSTUDIO`) onayı al → Panelden *Alt Kullanıcı / API Şifresi* aktif et.
  2. `.env` dosyasına yapıştır:
     ```env
     SMS_PROVIDER=Netgsm
     SMS_NETGSM_USERCODE=850xxxxxxx
     SMS_NETGSM_PASSWORD=netgsm_api_sifren
     SMS_NETGSM_MSGHEADER=MAKASSTUDIO
     ```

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
