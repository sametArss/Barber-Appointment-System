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
- [x] **İşletme içi yetki yükseltme (IDOR) düzeltmesi:**
  - `src/BarberBooking.Business/Services/ScheduleManager.cs:232` (`AuthorizeStaffScheduleAccessAsync`): `IsBusinessManagerOrOwner` rol kontrolü eklendi; `Employee` artık yalnızca kendi takvimini yönetebiliyor.
  - `src/BarberBooking.Business/Services/AppointmentManager.cs` (`CancelAppointmentAsync` ve `ProposeRescheduleAsync`): `Employee` artık yalnızca kendine atanmış randevulara işlem yapabiliyor.
- [~] **Onaysız personel ekleme açığı (Kısmi — Kritik engel kapatıldı):**
  - `src/BarberBooking.Business/Services/StaffManager.cs`: Pasif kullanıcı, `SystemAdmin`/`SuperAdmin` ve başka işletme `Owner`/`Manager` hesaplarının doğrudan personel olarak eklenmesi `403` ile engellendi; deterministik `business_id` önceliği eklendi. *(İleride tam davet/onay akışı eklenebilir.)*
- [ ] **Hardcoded secret temizliği:**
  - `src/BarberBooking.API/appsettings.json:3, 6` ve `docker-compose.yml:9, 32-34` içindeki DB şifrelerini ve `JwtSettings:SecretKey` değerini environment variable / secret manager'a taşı.
  - `appsettings.json:18` `AllowedHosts` değerini production domain ile sınırla.
- [~] **Token güvenliği ve Logout:**
  - [x] `POST /api/auth/logout` endpoint'i + Redis JWT blacklist + refresh token iptali tamamlandı.
  - [x] Refresh token reuse detection (iptal edilmiş refresh token tekrar gönderilirse kullanıcının tüm oturumlarını iptal et) tamamlandı.
  - [x] Frontend `useAuthStore.logout()` backend `/api/auth/logout` endpoint'ine bağlandı.
  - [ ] Frontend'de `localStorage` yerine `HttpOnly; Secure; SameSite` cookie değerlendirmesi (ileride güvenlik fazında).

### Gelir & İş Modeli *(API Key gerektirenler `API_KEY_INTEGRATIONS_TODO.md` dosyasına taşındı)*
- [ ] **Ödeme Altyapısı (iyzico / PayTR / Stripe):** → Bkz. `API_KEY_INTEGRATIONS_TODO.md`.
- [x] **Abonelik kotaları & özellik kısıtları:** `MaxMonthlyAppointments` randevu oluşturmada enforce edildi; `CheckAdvancedReportingAccessAsync` eklendi; aktif planlar Redis'te (30 dk) önbelleklendi.
- [~] **Gerçek E-posta & SMS sağlayıcıları:** `AppointmentReminderProcessor` 2 saatlik hatırlatmaları `INotificationService` üzerinden gönderecek şekilde güncellendi; gerçek provider API key entegrasyonu → Bkz. `API_KEY_INTEGRATIONS_TODO.md`.

### Altyapı, Docker & Nginx
- [x] **`docker-compose.prod.yml` & `.env.example`:** Env-tabanlı secret'lar, dışarıya kapalı DB/Redis, healthcheck ve bellek limitleriyle eklendi.
- [x] **Frontend & Nginx production ayarları:** `mediaService.ts` ve `frontend/Dockerfile` localhost hatası giderildi; `nginx.conf` içine `/uploads/`, `/health`, `client_max_body_size 10m`, `X-Forwarded-Proto`, security headers ve static cache eklendi.
- [x] **Reverse Proxy `ForwardedHeaders` & Rate Limit:** `Program.cs` içinde `KnownIPNetworks`/`KnownProxies` yapılandırıldı.
- [x] **Production `SystemAdmin` Bootstrap:** `DatabaseSeeder` + `Program.cs` içine env-tabanlı `InitialAdmin` bootstrap'ı eklendi.

---

## 3. 🟠 P1 — Yüksek Öncelikli Eksikler

### Auth & Hesap Yönetimi
- [x] **Şifremi Unuttum / Şifre Sıfırlama:** Backend (`POST /api/auth/forgot-password`, `POST /api/auth/reset-password`) + Frontend (`/forgot-password`, `LoginPage` bağlantısı) tamamlandı.
- [ ] **E-posta / Telefon (OTP) Doğrulama** *(Gerçek E-posta/SMS API key sonrası — Bkz. `API_KEY_INTEGRATIONS_TODO.md`)*.
- [~] **Şifre Değiştirme & Hesap Silme:** Backend 8+ karakter güçlü şifre politikası tamamlandı; profilde şifre değiştirme/hesap silme arayüzü büyük UI güncellemesinde cilalanacak.

### İş Mantığı & Zamanlama
- [x] **İptal son süresi (Cancellation Cutoff):** `AppointmentManager.CancelAppointmentAsync` içinde müşterinin `StartAt` geçtikten sonra veya randevuya 2 saatten az kala iptal etmesi engellendi; null `Reason` koruması eklendi.
- [x] **Askıya alınan işletme kontrolü:** `AppointmentManager.GetAvailableSlotsAsync` ve `CreateAppointmentAsync` içinde `branch.Business.IsActive` kontrolü eklendi.
- [x] **Ceza (Penalty) tutarlılığı & sahiplik doğrulaması:** Otomatik ve manuel ceza geçerliliği 90 gün olarak eşitlendi; `PenaltyManager.AddPenaltyAsync` içinde `CustomerUserId` ve `AppointmentId` sahiplik doğrulaması eklendi.
- [x] **Eksik arka plan işleri:** Saati geçmiş `Pending` randevuları otomatik iptal etme ve süresi dolan abonelikleri `Expired` yapma `AppointmentReminderProcessor` içine eklendi.
- [x] **Saat dilimi standardizasyonu:** `AppointmentManager` ve `AppointmentReminderProcessor` içinde `branch.TimeZoneId` kullanıldı.
- [x] **Müşteri spam randevu koruması:** Aynı müşterinin çakışan randevu alması (`409`) ve 5'ten fazla aktif `Pending` randevu oluşturması engellendi.

### Yasal / KVKK Uyumu
- [x] `/kvkk`, `/gizlilik-politikasi`, `/kullanim-kosullari` sayfaları (`LegalPage.tsx`) eklendi *(kayıt onay kutusu ve footer linkleri büyük UI güncellemesinde tasarımla birlikte yerleştirilecek)*.

### Depolama & Veritabanı
- [ ] **Object Storage geçişi:** `LocalFileStorageService` yerine S3 / Cloudflare R2 / MinIO → Bkz. `API_KEY_INTEGRATIONS_TODO.md`.
- [x] **Migration stratejisi:** `Database:AutoMigrate` flag'i, `EnableRetryOnFailure(5)` eklendi ve `PendingModelChangesWarning` bastırması kaldırıldı.
- [ ] **Global Tenant Query Filter & Index'ler:** Ana tenant tablolarına (`Appointment`, `Branch`, `Service`, `BusinessMember`, `Review`) `ITenantEntity` değerlendirmesi; `BusinessMembers(BusinessId, UserId)` ve `RefreshTokens(TokenHash)` için unique index; PostGIS `geography(Point, 4326)` geçişi.

---

## 4. 🟡 P2 — Orta Öncelikli Eksikler (Kalite, Ölçeklenme & UX)

- [x] **Otomatik Testler & CI/CD:** `tests/BarberBooking.Tests` xUnit projesi ve `.github/workflows/ci.yml` oluşturuldu.
- [x] **FluentValidation Kapsamı:** Auth şifre sıfırlama + randevu iptal + profil güncelleme + şifre değiştirme + ceza oluşturma validator'ları eklendi.
- [x] **API Güvenlik Başlıkları & HSTS:** `Program.cs` içinde global security header middleware ve non-Dev `UseHsts()` eklendi.
- [x] **Serilog `TenantId` düzeltmesi:** `Program.cs` `"BusinessId"` yerine `"business_id"` claim'ini okuyacak şekilde düzeltildi *(çoklu container için merkezi log toplama Seq/Loki/OTel ileride eklenecek)*.
- [x] **Frontend Production & UX:**
  - `GoogleSignInButton.tsx` production'da config uyarı kutusu gizlendi (`return null`).
  - `NotFoundPage.tsx` (404) eklendi; `RoleGuard.tsx` `SystemAdmin` yönlendirmesi düzeltildi.
  - `axios.ts` `navigator.locks` ile cross-tab refresh kilidi ve `/api/auth/google` exclusion eklendi.
  - `index.html` SEO/OG meta tag'leri, `public/favicon.svg` ve `public/robots.txt` eklendi.
  - `main.tsx` `ThemeAwareToaster` ve `ErrorBoundary.tsx` prod hata gizleme eklendi.
- [x] **Docker Hijyeni:** `.dockerignore`, `frontend/.dockerignore` ve `frontend/Dockerfile` `HEALTHCHECK` eklendi.

---

## 5. Yol Haritası
1. **Şimdi:** Production-Ready Redis Entegrasyonu (Cache + Distributed Lock + JWT Blacklist + HealthCheck).
2. **Faz 1 (Kapalı Beta):** P0 Güvenlik (IDOR, Staff onboarding, Secrets) + Docker/Nginx/ForwardedHeaders + `SystemAdmin` bootstrap.
3. **Faz 2 (Ticari Canlı):** Ödeme (iyzico/PayTR/Stripe) + Gerçek SMS/E-posta + Eksik Auth akışları + KVKK + İş mantığı düzeltmeleri.
4. **Faz 3 (Ölçeklenme):** S3/R2 medya + Otomatik Testler & CI/CD + FluentValidation + SEO/UX cilası.
