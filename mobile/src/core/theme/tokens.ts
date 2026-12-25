export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ColorPalette {
  bgCanvas: string;
  bgSurface: string;
  bgMuted: string;
  brandPrimary: string;
  brandPrimaryText: string;
  brandAccent: string;
  brandAccentPressed: string;
  brandAccentSoft: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  borderStrong: string;
  success: string;
  successBg: string;
  danger: string;
  dangerBg: string;
  warning: string;
  warningBg: string;
  overlay: string;
}

export const LIGHT_COLORS: ColorPalette = {
  bgCanvas: '#FAF9F6',
  bgSurface: '#FFFFFF',
  bgMuted: '#F4F4F5',
  brandPrimary: '#18181B',
  brandPrimaryText: '#FAF9F6',
  brandAccent: '#C87D55',
  brandAccentPressed: '#B36A43',
  brandAccentSoft: 'rgba(200, 125, 85, 0.12)',
  textPrimary: '#18181B',
  textSecondary: '#71717A',
  textTertiary: '#A1A1AA',
  border: '#E4E4E7',
  borderStrong: '#D4D4D8',
  success: '#15803D',
  successBg: '#F0FDF4',
  danger: '#B91C1C',
  dangerBg: '#FEF2F2',
  warning: '#B45309',
  warningBg: '#FFFBEB',
  overlay: 'rgba(24, 24, 27, 0.48)',
};

export const DARK_COLORS: ColorPalette = {
  bgCanvas: '#0C0C0E',
  bgSurface: '#141417',
  bgMuted: '#1E1E22',
  brandPrimary: '#FAF9F6',
  brandPrimaryText: '#18181B',
  brandAccent: '#D68E66',
  brandAccentPressed: '#C87D55',
  brandAccentSoft: 'rgba(214, 142, 102, 0.16)',
  textPrimary: '#FAF9F6',
  textSecondary: '#A1A1AA',
  textTertiary: '#71717A',
  border: '#27272A',
  borderStrong: '#3F3F46',
  success: '#4ADE80',
  successBg: 'rgba(21, 128, 61, 0.16)',
  danger: '#F87171',
  dangerBg: 'rgba(185, 28, 28, 0.16)',
  warning: '#FBBF24',
  warningBg: 'rgba(180, 83, 9, 0.18)',
  overlay: 'rgba(0, 0, 0, 0.68)',
};

export const FONTS = {
  displayBold: 'PlusJakartaSans_700Bold',
  displaySemiBold: 'PlusJakartaSans_600SemiBold',
  displayMedium: 'PlusJakartaSans_500Medium',
  sansRegular: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemiBold: 'Inter_600SemiBold',
  sansBold: 'Inter_700Bold',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 20,
  pill: 9999,
} as const;

export function getPalette(theme: ResolvedTheme): ColorPalette {
  return theme === 'dark' ? DARK_COLORS : LIGHT_COLORS;
}
