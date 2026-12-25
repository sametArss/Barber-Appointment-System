# MakasStudio Mobil Uygulaması (React Native + Expo)

MakasStudio web platformu ve `.NET 10` backend API'si ile %100 uyumlu, **Clean / Layered Architecture** prensipleriyle geliştirilmiş iOS & Android mobil uygulaması.

## Mimari Özeti
- `app/` — Expo Router dosya tabanlı navigasyon (`(auth)`, `(customer)/(tabs)`, `(partner)/(tabs)`, `branch/[id]`, `book/[branchId]`, `notifications`)
- `src/core/` — Config, Axios + 401 Refresh Token kuyruğu, `SecureStore`, `AppError`, MakasStudio Design Tokens (Light/Dark), Push Notification servisi
- `src/types/` — OpenAPI-ready backend DTO sözleşmeleri
- `src/domain/` — Saf TypeScript entity'ler, repository arayüzleri ve iş kuralları (`resolvePortal`, `authValidation`, `appointmentFilters`, `partnerMetrics`)
- `src/data/` — Datasource'lar, mapper'lar ve repository implementasyonları
- `src/presentation/` — MakasStudio Design System, Zustand store'ları (`useAuthStore`, `useThemeStore`, `useBookingDraftStore`) ve feature ekranları

## Kurulum & Çalıştırma

```bash
cd mobile
cp .env.example .env
npm install --legacy-peer-deps
```

### 1. Fiziksel Telefondan Lokal `.NET 10` API'ye Bağlanma
**Önerilen (HTTPS — Android/iOS engeli olmadan):**
```bash
cloudflared tunnel --url http://localhost:5000
```
Üretilen `https://...trycloudflare.com` adresini `mobile/.env` içindeki `EXPO_PUBLIC_API_BASE_URL` değerine yazın (veya VS Dev Tunnels kullanın).

**Alternatif (LAN IP):**
Backend'i `0.0.0.0:5000` üzerinden başlatıp bilgisayarınızın yerel IP adresini (`http://192.168.x.x:5000`) `.env` içine yazın.

### 2. Expo Go vs. Development Build
- **Hızlı UI / Auth testi:** `npx expo start` → Expo Go ile QR okutun.
- **Harita (`react-native-maps`), Push (`expo-notifications`) ve Native Google Sign-In için:**
  ```bash
  npx eas build --profile development --platform android
  # veya lokal native build:
  npx expo prebuild
  npx expo run:android
  ```
  *(Android harita için `.env` içinde `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` dolu olmalıdır.)*

## Test & Doğrulama
```bash
npm run typecheck   # TypeScript (tsc --noEmit)
npm test            # Jest + React Native Testing Library
```
