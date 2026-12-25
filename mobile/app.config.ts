import type { ConfigContext, ExpoConfig } from 'expo/config';

const isDev = process.env.APP_VARIANT !== 'production';
const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: isDev ? 'MakasStudio (Dev)' : 'MakasStudio',
  slug: 'makasstudio',
  scheme: 'makasstudio',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: isDev ? 'com.makasstudio.mobile.dev' : 'com.makasstudio.mobile',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'Yakınındaki berber ve bakım stüdyolarını gösterebilmek için konum iznine ihtiyacımız var.',
      NSPhotoLibraryUsageDescription:
        'Şube galerisine fotoğraf yükleyebilmek için fotoğraf arşivi iznine ihtiyacımız var.',
      ...(isDev
        ? {
            NSAppTransportSecurity: {
              NSAllowsLocalNetworking: true,
            },
          }
        : {}),
    },
  },
  android: {
    package: isDev ? 'com.makasstudio.mobile.dev' : 'com.makasstudio.mobile',
    adaptiveIcon: {
      backgroundColor: '#FAF9F6',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    permissions: [
      'ACCESS_COARSE_LOCATION',
      'ACCESS_FINE_LOCATION',
    ],
    ...(googleMapsApiKey
      ? {
          config: {
            googleMaps: {
              apiKey: googleMapsApiKey,
            },
          },
        }
      : {}),
  },
  web: {
    bundler: 'metro',
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-font',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#FAF9F6',
        image: './assets/icon.png',
        imageWidth: 160,
      },
    ],
    'expo-image',
    'expo-image-picker',
    'expo-notifications',
  ],
  experiments: {
    typedRoutes: true,
  },
});
