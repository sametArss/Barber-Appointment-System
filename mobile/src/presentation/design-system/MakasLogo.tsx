import React from 'react';
import { Scissors } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import { useAppTheme } from '@/presentation/store/useThemeStore';
import { AppText } from './AppText';

export interface MakasLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const MakasLogo: React.FC<MakasLogoProps> = ({
  size = 'md',
  showWordmark = true,
}) => {
  const { colors } = useAppTheme();
  const boxSize = size === 'sm' ? 30 : size === 'lg' ? 44 : 36;
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.iconBox,
          {
            width: boxSize,
            height: boxSize,
            backgroundColor: colors.brandPrimary,
          },
        ]}
      >
        <Scissors size={iconSize} color={colors.brandAccent} strokeWidth={2.2} />
      </View>
      {showWordmark ? (
        <View>
          <AppText variant={size === 'lg' ? 'h2' : 'h3'}>
            Makas<AppText variant={size === 'lg' ? 'h2' : 'h3'} color={colors.brandAccent}>Studio</AppText>
          </AppText>
        </View>
      ) : null}
    </View>
  );
};

export const MakasLoader: React.FC<{ label?: string }> = ({ label = 'Yükleniyor...' }) => {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.loaderContainer, { backgroundColor: colors.bgCanvas }]}>
      <ActivityIndicator size="large" color={colors.brandAccent} />
      {label ? (
        <AppText variant="bodyMuted" style={styles.loaderText}>
          {label}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  iconBox: {
    borderRadius: RADIUS.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: SPACING.md,
  },
  loaderText: {
    textAlign: 'center',
  },
});
