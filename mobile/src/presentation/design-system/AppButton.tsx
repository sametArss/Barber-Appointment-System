import React from 'react';
import * as Haptics from 'expo-haptics';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { FONTS, RADIUS, SPACING } from '@/core/theme/tokens';
import { useAppTheme } from '@/presentation/store/useThemeStore';
import { AppText } from './AppText';

export type AppButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
export type AppButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps {
  title: string;
  onPress?: () => void;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  haptic = true,
  style,
  testID,
}) => {
  const { colors } = useAppTheme();
  const isDisabled = disabled || loading;

  const paletteMap: Record<
    AppButtonVariant,
    { bg: string; border: string; text: string }
  > = {
    primary: {
      bg: colors.brandPrimary,
      border: colors.brandPrimary,
      text: colors.brandPrimaryText,
    },
    accent: {
      bg: colors.brandAccent,
      border: colors.brandAccent,
      text: '#FFFFFF',
    },
    secondary: {
      bg: colors.bgSurface,
      border: colors.border,
      text: colors.textPrimary,
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      text: colors.textPrimary,
    },
    danger: {
      bg: colors.danger,
      border: colors.danger,
      text: '#FFFFFF',
    },
  };

  const current = paletteMap[variant];

  const handlePress = () => {
    if (isDisabled) return;
    if (haptic && Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress?.();
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        sizeStyles[size],
        {
          backgroundColor: current.bg,
          borderColor: current.border,
          opacity: isDisabled ? 0.55 : pressed ? 0.86 : 1,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={current.text} testID="app-button-loader" />
      ) : (
        <View style={styles.content}>
          {leftIcon}
          <AppText
            variant="bodyMedium"
            color={current.text}
            style={[styles.label, size === 'sm' && styles.labelSm]}
          >
            {title}
          </AppText>
          {rightIcon}
        </View>
      )}
    </Pressable>
  );
};

const sizeStyles = StyleSheet.create({
  sm: {
    minHeight: 38,
    paddingHorizontal: SPACING.md,
  },
  md: {
    minHeight: 48,
    paddingHorizontal: SPACING.lg,
  },
  lg: {
    minHeight: 54,
    paddingHorizontal: SPACING.xl,
  },
});

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
  },
  labelSm: {
    fontSize: 13,
  },
});
