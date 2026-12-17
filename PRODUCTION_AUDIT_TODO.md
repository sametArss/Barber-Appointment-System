# BarberBooking SaaS — Production Readiness & Güvenlik Analizi (TODO)

> **Analiz Tarihi:** 17 Aralık 2026  
> **Durum:** Mimari ve domain temeli güçlü; ancak **P0 kritik maddeler çözülmeden ticari Production'a çıkılması önerilmez.**

---

## 1. Güçlü Yanlar (Korunacak Altyapı)
- **Çifte Randevu Koruması:** `20261127130038_AddAppointmentOverlapExclusionConstraint.cs` üzerinde PostgreSQL `btree_gist` exclusion constraint (`EX_Appointments_StaffProfileId_TimeRange`).
- **Güvenli Medya Yükleme:** `MediaManager.cs` magic-bytes kontrolü, ImageSharp WebP re-encode, EXIF temizleme, 5 MB / 10 fotoğraf kotası.
- **Şifre & Google Auth Temeli:** PBKDF2-HMAC-SHA512 (`PasswordHasher.cs`), 5 hatalı denemede 10 dk kilitleme, Google ID token doğrulama ve `GoogleSubjectId` kontrolü.
- **Multi-Replica Güvenli Worker:** `AppointmentReminderProcessor.cs` PostgreSQL `pg_try_advisory_xact_lock` kullanımı.
- **Frontend Temeli:** Strict TypeScript, 26 sayfada `React.lazy` code-splitting, global `ErrorBoundary`, gerçek API'lere bağlı 4 rol paneli (Müşteri, Çalışan, İşletme Admin, SuperAdmin).

---

## 2. 🔴 P0 — Kritik (Canlıya Çıkış Bloklayıcıları)

### Güvenlik & Yetkilendirme
- [ ] **İşletme içi yetki yükseltme (IDOR) düzeltmesi:**
  - `src/BarberBooking.Business/Services/ScheduleManager.cs:232` (`AuthorizeStaffScheduleAccessAsync`): `business_id` yanında `BusinessOwner` / `BusinessManager` rol kontrolü ekle; `Employee` sadece kendi takvimini yönetebilsin.
  - `src/BarberBooking.Business/Services/AppointmentManager.cs:446` (`CancelAppointmentAsync`) ve `:834` (`ProposeRescheduleAsync`): `Employee` sadece kendine atanmış randevulara işlem yapabilsin.
- [ ] **Onaysız personel ekleme açığı:**
  - `src/BarberBooking.Business/Services/StaffManager.cs:60-104` (`CreateStaffAsync`): Mevcut kullanıcıları (özellikle `SystemAdmin` veya başka işletme sahiplerini) onaysız `Employee` yapmayı engelle; davet (invitation) akışına geçir.
- [ ] **Hardcoded secret temizliği:**
  - `src/BarberBooking.API/appsettings.json:3, 6` ve `docker-compose.yml:9, 32-34` içindeki DB şifrelerini ve `JwtSettings:SecretKey` değerini environment variable / secret manager'a taşı.
  - `appsettings.json:18` `AllowedHosts` değerini production domain ile sınırla.
- [ ] **Token güvenliği ve Logout:**
  - `POST /api/auth/logout` endpoint'i + Redis JWT blacklist + refresh token iptali *(Redis entegrasyonu kapsamında yapılacak)*.
  - Frontend'de `localStorage` yerine `HttpOnly; Secure; SameSite` cookie değerlendirmesi veya XSS sertleştirmesi (`frontend/src/store/useAuthStore.ts:81-90`).
  - Frontend logout aksiyonlarını backend `/api/auth/logout` endpoint'ine bağla.
  - Refresh token reuse detection (iptal edilmiş refresh token tekrar gönderilirse kullanıcının tüm oturumlarını iptal et).

### Gelir & İş Modeli
- [ ] **Ödeme Altyapısı (iyzico / PayTR / Stripe):**
  - `src/BarberBooking.Business/Services/SubscriptionManager.cs:90-141` ve `frontend/src/pages/admin/AdminSubscriptionPage.tsx:62-82` — ödeme doğrulaması ve webhook olmadan ücretsiz `Active` abonelik açılmasını kaldır.
- [ ] **Abonelik kotaları & özellik kısıtları:**
  - `MaxMonthlyAppointments`, `HasSmsNotification`, `HasAdvancedReporting` limitlerini `AppointmentManager`, `NotificationManager` ve `ReportingManager` içinde enforce et.
- [ ] **Gerçek E-posta & SMS sağlayıcıları:**
  - `NullEmailSender` ve `NullSmsSender` (`src/BarberBooking.Business/DependencyInjection.cs:35-36`) yerine gerçek sağlayıcılar (Resend/SMTP + Netgsm/İleti Merkezi) bağla.
  - `AppointmentReminderProcessor.cs:98-107` 2 saatlik hatırlatmaları direkt DB insert yerine `INotificationService` üzerinden gönder.

### Altyapı, Docker & Nginx
- [ ] **`docker-compose.yml` düzeltmeleri:**
  - `barberbooking-api` DB bağlantısını `host.docker.internal` / `Password=123` yerine container içi `barberbooking-db` ile hizala; `ASPNETCORE_ENVIRONMENT=Production` konfigürasyonu (ayrı `docker-compose.prod.yml` önerilir); PostgreSQL `5432` portunu dışarıya kapat; container healthcheck ve resource limitleri ekle.
- [ ] **Frontend & Nginx production ayarları:**
  - `frontend/src/services/mediaService.ts:16` ve `frontend/Dockerfile:10` içindeki `http://localhost:5000` fallback'ini `import.meta.env.PROD ? '' : 'http://localhost:5000'` yap.
  - `frontend/nginx.conf`: `/uploads/` reverse proxy ekle, `client_max_body_size 10m;` ekle, `X-Forwarded-Proto $scheme` ekle, TLS/HTTPS ve security headers (`HSTS`, `CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`) ekle, static asset cache kuralları ekle.
- [ ] **Reverse Proxy `ForwardedHeaders` & Rate Limit:**
  - `src/BarberBooking.API/Program.cs:169-172`: `KnownProxies` / `KnownNetworks` tanımla ki Nginx arkasında tüm kullanıcılar tek IP rate-limit kovasına düşmesin.
- [ ] **Production `SystemAdmin` Bootstrap:**
  - `src/BarberBooking.DataAccess/Seed/DatabaseSeeder.cs:34-61`: Production ortamında ilk `SystemAdmin` hesabını oluşturacak güvenli env/CLI bootstrap mekanizması ekle.

---

## 3. 🟠 P1 — Yüksek Öncelikli Eksikler

### Auth & Hesap Yönetimi
- [ ] **Şifremi Unuttum / Şifre Sıfırlama** (Backend + Frontend).
- [ ] **E-posta / Telefon (OTP) Doğrulama** (`User.IsEmailVerified` akışının tamamlanması).
- [ ] **Şifre Değiştirme & Hesap Silme** (Frontend `CustomerProfilePage.tsx` + 8+ karakter güçlü şifre politikası).

### İş Mantığı & Zamanlama
- [ ] **İptal son süresi (Cancellation Cutoff):** `AppointmentManager.cs:424-501` müşterinin `StartAt` geçtikten sonra veya randevuya X dakika kala iptal edip No-Show cezasından kaçmasını engelle.
- [ ] **Askıya alınan işletme kontrolü:** `AppointmentManager.cs:35-39, 182-186` içinde `branch.Business.IsActive` kontrolü ekle.
- [ ] **Ceza (Penalty) tutarlılığı & sahiplik doğrulaması:** 30 gün vs 90 gün çelişkisini gider (`AppointmentManager.cs:619` vs `PenaltyManager.cs:17`); `PenaltyManager.AddPenaltyAsync` içinde `AppointmentId` ve `CustomerUserId` sahiplik doğrulaması yap.
- [ ] **Eksik arka plan işleri:** Saati geçmiş `Pending` randevuları otomatik expire etme + süresi dolan abonelikleri `Expired` yapma + cleanup metodlarını advisory lock içine alma.
- [ ] **Saat dilimi standardizasyonu:** Sabit `TimeSpan.FromHours(3)` yerine her yerde `branch.TimeZoneId` kullan (`AppointmentManager.cs:270, 363, 1300`).
- [ ] **Müşteri spam randevu koruması:** Aynı müşterinin aynı saatte farklı personellere üst üste randevu almasını veya sınırsız `Pending` biriktirmesini sınırla.

### Yasal / KVKK Uyumu
- [ ] KVKK Aydınlatma Metni, Gizlilik Politikası, Kullanım Koşulları, Mesafeli Satış Sözleşmesi sayfaları ve kayıt anında açık rıza/onay kutuları.

### Depolama & Veritabanı
- [ ] **Object Storage geçişi:** `LocalFileStorageService` yerine S3 / Cloudflare R2 / MinIO + CDN.
- [ ] **Migration stratejisi:** Startup'ta otomatik `Database.MigrateAsync()` yerine CI/CD migration adımı / `Database:AutoMigrate` flag'i; `EnableRetryOnFailure()` ekle; `PendingModelChangesWarning` bastırmasını kaldır.
- [ ] **Global Tenant Query Filter & Index'ler:** Ana tenant tablolarına (`Appointment`, `Branch`, `Service`, `BusinessMember`, `Review`) `ITenantEntity` değerlendirmesi; `BusinessMembers(BusinessId, UserId)` ve `RefreshTokens(TokenHash)` için unique index; PostGIS `geography(Point, 4326)` geçişi.

---

## 4. 🟡 P2 — Orta Öncelikli Eksikler (Kalite, Ölçeklenme & UX)

- [ ] **Otomatik Testler & CI/CD:** `tests/` altında Unit + Integration (Testcontainers) + Concurrency testleri; Frontend Vitest/Playwright + ESLint; `.github/workflows/` CI/CD ve güvenlik taramaları.
- [ ] **FluentValidation Kapsamı:** Sadece 2 validator var; tüm DTO'lar için validator ekle (null string NRE 500 hatalarını önle).
- [ ] **API Güvenlik Başlıkları & HSTS:** `Program.cs` içinde global security header middleware ve non-Dev `UseHsts()`.
- [ ] **Serilog `TenantId` düzeltmesi:** `Program.cs:233` `"BusinessId"` yerine `"business_id"` claim'ini okumalı; çoklu container için merkezi log toplama (Seq/Loki/OTel).
- [ ] **Frontend UX & SEO:**
  - `GoogleSignInButton.tsx:23-33` production'da config uyarı kutusunu gizle (`return null`).
  - 404 sayfası ekle; `RoleGuard.tsx` `SystemAdmin` yönlendirme hatasını düzelt.
  - Cross-tab refresh token kilidi (`BroadcastChannel` / `navigator.locks`); `/api/auth/google` refresh exclusion listesine ekle.
  - `index.html` SEO/OG meta tag'leri, favicon, `robots.txt`, `sitemap.xml`, PWA manifest.
  - `NotificationBell` için SignalR/SSE değerlendirmesi, React Query geçişi, Toaster tema uyumu, erişilebilirlik (aria/focus trap).
- [ ] **Docker Hijyeni:** `.dockerignore` güncelle (`frontend/`, `logs/`, `uploads/`, `.env`), `frontend/.dockerignore` ekle, `nginx-unprivileged` ve container `HEALTHCHECK` ekle.

---

## 5. Yol Haritası
1. **Şimdi:** Production-Ready Redis Entegrasyonu (Cache + Distributed Lock + JWT Blacklist + HealthCheck).
2. **Faz 1 (Kapalı Beta):** P0 Güvenlik (IDOR, Staff onboarding, Secrets) + Docker/Nginx/ForwardedHeaders + `SystemAdmin` bootstrap.
3. **Faz 2 (Ticari Canlı):** Ödeme (iyzico/PayTR/Stripe) + Gerçek SMS/E-posta + Eksik Auth akışları + KVKK + İş mantığı düzeltmeleri.
4. **Faz 3 (Ölçeklenme):** S3/R2 medya + Otomatik Testler & CI/CD + FluentValidation + SEO/UX cilası.
