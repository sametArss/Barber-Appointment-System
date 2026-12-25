import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bell, LogOut, Monitor, Moon, Sun } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppError } from '@/core/error/AppError';
import { RADIUS, SPACING, type ThemeMode } from '@/core/theme/tokens';
import { customerRepository } from '@/data/repositories/customer.repository';
import type { ICustomerRepository } from '@/domain/repositories/ICustomerRepository';
import { isPartnerUser } from '@/domain/usecases/resolvePortal';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppInput,
  AppText,
} from '@/presentation/design-system';
import { useAuthActions } from '@/presentation/features/auth/hooks/useAuthActions';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export interface ProfileScreenProps {
  onOpenNotifications: () => void;
  repository?: ICustomerRepository;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onOpenNotifications,
  repository = customerRepository,
}) => {
  const { colors, mode, setMode } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const updateUserProfile = useAuthStore((s) => s.updateUserProfile);
  const setPreferredPortal = useAuthStore((s) => s.setPreferredPortal);
  const { logoutMutation } = useAuthActions();

  const { data: profile } = useQuery({
    queryKey: ['my-profile'],
    queryFn: () => repository.getMyProfile(),
  });

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unread-notifications'],
    queryFn: () => repository.getUnreadCount(),
  });

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName);
      setLastName(profile.lastName);
      setPhoneNumber(profile.phoneNumber);
    } else if (user) {
      const parts = user.fullName.trim().split(' ');
      setFirstName(parts[0] ?? '');
      setLastName(parts.slice(1).join(' '));
      setPhoneNumber(user.phoneNumber ?? '');
    }
  }, [profile, user]);

  const updateMutation = useMutation({
    mutationFn: () =>
      repository.updateMyProfile({
        firstName,
        lastName,
        phoneNumber,
      }),
    onSuccess: () => {
      updateUserProfile({
        fullName: `${firstName.trim()} ${lastName.trim()}`.trim(),
        phoneNumber: phoneNumber.trim(),
      });
      setFeedback({ type: 'success', message: 'Profil bilgilerin güncellendi.' });
    },
    onError: (err) => {
      const appErr = err instanceof AppError ? err : null;
      setFeedback({ type: 'error', message: appErr?.message ?? 'Profil güncellenemedi.' });
    },
  });

  const canSwitchPartner = isPartnerUser(user?.roles ?? []);

  const themeOptions: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { id: 'light', label: 'Açık', icon: <Sun size={14} color={colors.brandAccent} /> },
    { id: 'dark', label: 'Koyu', icon: <Moon size={14} color={colors.brandAccent} /> },
    { id: 'system', label: 'Sistem', icon: <Monitor size={14} color={colors.brandAccent} /> },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <View style={styles.flex}>
            <AppText variant="eyebrow">Hesabım</AppText>
            <AppText variant="display">{user?.fullName ?? 'Kullanıcı'}</AppText>
            <AppText variant="bodyMuted">{user?.email}</AppText>
          </View>

          <Pressable
            onPress={onOpenNotifications}
            style={[styles.notifBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
            accessibilityLabel="Bildirimler"
          >
            <Bell size={20} color={colors.textPrimary} />
            {unreadCount > 0 ? (
              <View style={[styles.badgeDot, { backgroundColor: colors.brandAccent }]}>
                <AppText variant="caption" color="#FFFFFF" style={styles.badgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </AppText>
              </View>
            ) : null}
          </Pressable>
        </View>

        {profile ? (
          <View style={styles.statsRow}>
            <AppCard style={styles.statCard}>
              <AppText variant="h2" tabular>
                {profile.totalAppointments}
              </AppText>
              <AppText variant="caption">Toplam Randevu</AppText>
            </AppCard>
            <AppCard style={styles.statCard}>
              <AppText variant="h2" tabular>
                {profile.completedAppointments}
              </AppText>
              <AppText variant="caption">Tamamlanan</AppText>
            </AppCard>
          </View>
        ) : null}

        {/* Kişisel Bilgiler */}
        <AppCard style={styles.card}>
          <AppText variant="h3">Kişisel Bilgiler</AppText>

          {feedback ? (
            <AppBadge
              label={feedback.message}
              variant={feedback.type === 'success' ? 'success' : 'danger'}
            />
          ) : null}

          <View style={styles.row}>
            <View style={styles.flex}>
              <AppInput label="Ad" value={firstName} onChangeText={setFirstName} />
            </View>
            <View style={styles.flex}>
              <AppInput label="Soyad" value={lastName} onChangeText={setLastName} />
            </View>
          </View>

          <AppInput
            label="Telefon"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            keyboardType="phone-pad"
          />

          <AppButton
            testID="profile-save-btn"
            title="Bilgileri Kaydet"
            variant="primary"
            fullWidth
            loading={updateMutation.isPending}
            onPress={() => {
              setFeedback(null);
              updateMutation.mutate();
            }}
          />
        </AppCard>

        {/* Görünüm / Tema */}
        <AppCard style={styles.card}>
          <AppText variant="h3">Tema</AppText>
          <View style={styles.themeRow}>
            {themeOptions.map((opt) => {
              const active = mode === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setMode(opt.id)}
                  style={[
                    styles.themeChip,
                    {
                      backgroundColor: active ? colors.brandPrimary : colors.bgMuted,
                      borderColor: active ? colors.brandPrimary : colors.border,
                    },
                  ]}
                >
                  {opt.icon}
                  <AppText
                    variant="caption"
                    color={active ? colors.brandPrimaryText : colors.textPrimary}
                  >
                    {opt.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </AppCard>

        {/* Portal & Çıkış */}
        <AppCard style={styles.card}>
          {canSwitchPartner ? (
            <AppButton
              title="Berber / İşletme Moduna Geç"
              variant="accent"
              fullWidth
              onPress={() => setPreferredPortal('partner')}
            />
          ) : null}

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
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: SPACING.xxxl },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  notifBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { fontSize: 10 },
  statsRow: { flexDirection: 'row', gap: SPACING.md },
  statCard: { flex: 1, alignItems: 'center', gap: 4 },
  card: { gap: SPACING.md },
  row: { flexDirection: 'row', gap: SPACING.md },
  themeRow: { flexDirection: 'row', gap: SPACING.sm },
  themeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
});
