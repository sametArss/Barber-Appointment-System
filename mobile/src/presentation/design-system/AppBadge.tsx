import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { FONTS, RADIUS, SPACING } from '@/core/theme/tokens';
import { useAppTheme } from '@/presentation/store/useThemeStore';
import { AppText } from './AppText';

export type AppBadgeVariant = 'default' | 'accent' | 'success' | 'danger' | 'warning';

export interface AppBadgeProps {
  label: string;
  variant?: AppBadgeVariant;
  style?: StyleProp<ViewStyle>;
}

export const AppBadge: React.FC<AppBadgeProps> = ({
  label,
  variant = 'default',
  style,
}) => {
  const { colors } = useAppTheme();

  const map: Record<AppBadgeVariant, { bg: string; text: string }> = {
    default: { bg: colors.bgMuted, text: colors.textSecondary },
    accent: { bg: colors.brandAccentSoft, text: colors.brandAccent },
    success: { bg: colors.successBg, text: colors.success },
    danger: { bg: colors.dangerBg, text: colors.danger },
    warning: { bg: colors.warningBg, text: colors.warning },
  };

  const current = map[variant];

  return (
    <View style={[styles.badge, { backgroundColor: current.bg }, style]}>
      <AppText variant="caption" color={current.text} style={styles.text}>
        {label}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  text: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
  },
});
