import React from 'react';
import { LogOut, Moon, Sun, UserCheck } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACING } from '@/core/theme/tokens';
import { AppBadge, AppButton, AppCard, AppText } from '@/presentation/design-system';
import { useAuthActions } from '@/presentation/features/auth/hooks/useAuthActions';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export default function PartnerSettingsTab() {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const setPreferredPortal = useAuthStore((s) => s.setPreferredPortal);
  const { logoutMutation } = useAuthActions();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <AppText variant="eyebrow">Partner Hesabı</AppText>
          <AppText variant="display">{user?.fullName ?? 'Partner'}</AppText>
          <AppText variant="bodyMuted">{user?.email}</AppText>
          <AppBadge label={(user?.roles ?? []).join(' · ')} variant="accent" />
        </View>

        <AppCard style={styles.card}>
          <AppButton
            title={isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
            variant="secondary"
            fullWidth
            onPress={toggleTheme}
            leftIcon={
              isDark ? (
                <Sun size={16} color={colors.brandAccent} />
              ) : (
                <Moon size={16} color={colors.textPrimary} />
              )
            }
          />
          <AppButton
            title="Müşteri Moduna Geç"
            variant="primary"
            fullWidth
            onPress={() => setPreferredPortal('customer')}
            leftIcon={<UserCheck size={16} color={colors.brandPrimaryText} />}
          />
          <AppButton
            title="Çıkış Yap"
            variant="danger"
            fullWidth
            loading={logoutMutation.isPending}
            onPress={() => logoutMutation.mutate()}
            leftIcon={<LogOut size={16} color="#FFFFFF" />}
          />
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: SPACING.xl, gap: SPACING.xl },
  header: { gap: SPACING.xs + 2 },
  card: { gap: SPACING.md },
});
