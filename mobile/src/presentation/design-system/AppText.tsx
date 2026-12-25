import React from 'react';
import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { FONTS } from '@/core/theme/tokens';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export type AppTextVariant =
  | 'eyebrow'
  | 'display'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodyMedium'
  | 'bodyMuted'
  | 'caption'
  | 'label';

export interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  tabular?: boolean;
  color?: string;
}

export const AppText: React.FC<AppTextProps> = ({
  variant = 'body',
  tabular = false,
  color,
  style,
  children,
  ...rest
}) => {
  const { colors } = useAppTheme();

  const variantColor: Record<AppTextVariant, string> = {
    eyebrow: colors.brandAccent,
    display: colors.textPrimary,
    h2: colors.textPrimary,
    h3: colors.textPrimary,
    body: colors.textPrimary,
    bodyMedium: colors.textPrimary,
    bodyMuted: colors.textSecondary,
    caption: colors.textSecondary,
    label: colors.textPrimary,
  };

  const tabularStyle: TextStyle | undefined = tabular
    ? { fontVariant: ['tabular-nums'] }
    : undefined;

  return (
    <Text
      style={[
        styles[variant],
        { color: color ?? variantColor[variant] },
        tabularStyle,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  display: {
    fontFamily: FONTS.displayBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  h2: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  h3: {
    fontFamily: FONTS.displaySemiBold,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  body: {
    fontFamily: FONTS.sansRegular,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyMedium: {
    fontFamily: FONTS.sansMedium,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyMuted: {
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 16,
  },
  label: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    lineHeight: 18,
  },
});
