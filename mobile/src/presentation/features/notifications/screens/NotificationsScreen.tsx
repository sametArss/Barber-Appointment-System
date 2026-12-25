import React from 'react';
import { FlashList } from '@shopify/flash-list';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bell, CheckCheck } from 'lucide-react-native';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACING } from '@/core/theme/tokens';
import { customerRepository } from '@/data/repositories/customer.repository';
import type { ICustomerRepository } from '@/domain/repositories/ICustomerRepository';
import { formatAppointmentDateTime } from '@/domain/usecases/appointmentFilters';
import { AppButton, AppCard, AppText, EmptyState } from '@/presentation/design-system';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export interface NotificationsScreenProps {
  onBack: () => void;
  repository?: ICustomerRepository;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  onBack,
  repository = customerRepository,
}) => {
  const { colors } = useAppTheme();
  const queryClient = useQueryClient();

  const {
    data: notifications = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['my-notifications'],
    queryFn: () => repository.getNotifications(false),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => repository.markNotificationRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['unread-notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => repository.markAllNotificationsRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['unread-notifications'] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} hitSlop={8}>
          <ArrowLeft size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.flex}>
          <AppText variant="eyebrow">Bildirim Merkezi</AppText>
          <AppText variant="h2">Bildirimler</AppText>
        </View>
        {unreadCount > 0 ? (
          <AppButton
            testID="mark-all-read-btn"
            title="Tümünü Oku"
            variant="secondary"
            size="sm"
            loading={markAllMutation.isPending}
            onPress={() => markAllMutation.mutate()}
            leftIcon={<CheckCheck size={14} color={colors.brandAccent} />}
          />
        ) : null}
      </View>

      <FlashList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.brandAccent}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              if (!item.isRead) {
                markReadMutation.mutate(item.id);
              }
            }}
          >
            <AppCard
              style={[
                styles.card,
                !item.isRead && {
                  borderLeftWidth: 3,
                  borderLeftColor: colors.brandAccent,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <AppText variant="label" style={styles.flex}>
                  {item.title}
                </AppText>
                {!item.isRead ? (
                  <View style={[styles.dot, { backgroundColor: colors.brandAccent }]} />
                ) : null}
              </View>
              <AppText variant="bodyMuted">{item.message}</AppText>
              <AppText variant="caption" tabular>
                {formatAppointmentDateTime(item.createdDate)}
              </AppText>
            </AppCard>
          </Pressable>
        )}
        ListEmptyComponent={
          !isLoading ? (
            <EmptyState
              icon={<Bell size={26} color={colors.brandAccent} />}
              title="Henüz bildirimin yok"
              description="Randevu hatırlatmaları ve güncellemeler burada görünecek."
            />
          ) : null
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    gap: 6,
    marginBottom: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
