import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export interface AppCardProps extends ViewProps {
  padded?: boolean;
  muted?: boolean;
}

export const AppCard: React.FC<AppCardProps> = ({
  padded = true,
  muted = false,
  style,
  children,
  ...rest
}) => {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: muted ? colors.bgMuted : colors.bgSurface,
          borderColor: colors.border,
        },
        padded && styles.padded,
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  padded: {
    padding: SPACING.lg,
  },
});
