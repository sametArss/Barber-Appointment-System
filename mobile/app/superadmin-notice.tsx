import React from 'react';
import { ShieldAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACING } from '@/core/theme/tokens';
import { AppButton, AppCard, AppText, EmptyState } from '@/presentation/design-system';
import { useAuthActions } from '@/presentation/features/auth/hooks/useAuthActions';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export default function SuperAdminNoticeScreen() {
  const { colors } = useAppTheme();
  const { logoutMutation } = useAuthActions();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <View style={styles.container}>
        <AppCard>
          <EmptyState
            icon={<ShieldAlert size={28} color={colors.brandAccent} />}
            title="Sistem Yöneticisi Paneli Web'de"
            description="SystemAdmin işlemleri güvenlik gereği yalnızca MakasStudio web platformu üzerinden yönetilir."
          />
          <AppButton
            title="Oturumu Kapat"
            variant="primary"
            fullWidth
            loading={logoutMutation.isPending}
            onPress={() => logoutMutation.mutate()}
          />
        </AppCard>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, justifyContent: 'center', padding: SPACING.xl },
});
