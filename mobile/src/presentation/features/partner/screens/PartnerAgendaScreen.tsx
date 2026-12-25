import React, { useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Check,
  Clock,
  Phone,
  UserX,
  X,
} from 'lucide-react-native';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import { partnerRepository } from '@/data/repositories/partner.repository';
import {
  buildUpcomingDates,
  formatCurrencyTRY,
  type AppointmentItem,
} from '@/domain/entities/booking';
import type { IPartnerRepository } from '@/domain/repositories/IPartnerRepository';
import { formatAppointmentDateTime } from '@/domain/usecases/appointmentFilters';
import { computeDailyPartnerMetrics } from '@/domain/usecases/partnerMetrics';
import { hasAnyRole } from '@/domain/usecases/resolvePortal';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppText,
  EmptyState,
} from '@/presentation/design-system';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { useAppTheme } from '@/presentation/store/useThemeStore';
import { AppointmentStatus } from '@/types/booking';

export interface PartnerAgendaScreenProps {
  repository?: IPartnerRepository;
}

export const PartnerAgendaScreen: React.FC<PartnerAgendaScreenProps> = ({
  repository = partnerRepository,
}) => {
  const { colors } = useAppTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isManager = hasAnyRole(user?.roles ?? [], ['BusinessOwner', 'BusinessManager']);

  const dates = useMemo(() => buildUpcomingDates(7), []);
  const [selectedDate, setSelectedDate] = useState(dates[0].isoDate);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);

  const { data: branches = [] } = useQuery({
    queryKey: ['partner-branches'],
    queryFn: () => repository.getMyBranches(),
    enabled: isManager,
  });

  const activeBranchId = selectedBranchId ?? branches[0]?.id ?? null;

  const {
    data: appointments = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: isManager
      ? ['partner-branch-appointments', activeBranchId, selectedDate]
      : ['partner-work-appointments'],
    queryFn: () =>
      isManager && activeBranchId
        ? repository.getBranchAppointments(activeBranchId, selectedDate)
        : repository.getMyWorkAppointments(),
    enabled: !isManager || Boolean(activeBranchId),
  });

  const metrics = useMemo(() => computeDailyPartnerMetrics(appointments), [appointments]);

  const statusMutation = useMutation({
    mutationFn: ({
      appointmentId,
      newStatus,
    }: {
      appointmentId: string;
      newStatus: AppointmentStatus;
    }) => repository.updateAppointmentStatus({ appointmentId, newStatus }, isManager),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['partner-branch-appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['partner-work-appointments'] });
    },
  });

  const renderStatusBadge = (status: AppointmentStatus, label: string) => {
    if (status === AppointmentStatus.Confirmed) return <AppBadge label="Onaylı" variant="success" />;
    if (status === AppointmentStatus.Pending) return <AppBadge label="Bekliyor" variant="warning" />;
    if (status === AppointmentStatus.Completed) return <AppBadge label="Tamamlandı" variant="accent" />;
    if (status === AppointmentStatus.NoShow) return <AppBadge label="Gelmedi" variant="danger" />;
    if (status === AppointmentStatus.Cancelled) return <AppBadge label="İptal" variant="danger" />;
    return <AppBadge label={label} variant="default" />;
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <View style={styles.titleBlock}>
        <AppText variant="eyebrow">
          {isManager ? 'İşletme Paneli' : 'Berber Ajandası'}
        </AppText>
        <AppText variant="display">Günlük Akış</AppText>
      </View>

      {isManager && branches.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.chipRow}>
            {branches.map((b) => {
              const active = b.id === activeBranchId;
              return (
                <Pressable
                  key={b.id}
                  onPress={() => setSelectedBranchId(b.id)}
                  style={[
                    styles.branchChip,
                    {
                      backgroundColor: active ? colors.brandPrimary : colors.bgSurface,
                      borderColor: active ? colors.brandPrimary : colors.border,
                    },
                  ]}
                >
                  <AppText
                    variant="caption"
                    color={active ? colors.brandPrimaryText : colors.textPrimary}
                  >
                    {b.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {isManager ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.chipRow}>
            {dates.map((d) => {
              const active = d.isoDate === selectedDate;
              return (
                <Pressable
                  key={d.isoDate}
                  onPress={() => setSelectedDate(d.isoDate)}
                  style={[
                    styles.dateChip,
                    {
                      backgroundColor: active ? colors.brandAccent : colors.bgSurface,
                      borderColor: active ? colors.brandAccent : colors.border,
                    },
                  ]}
                >
                  <AppText
                    variant="caption"
                    color={active ? '#FFFFFF' : colors.textSecondary}
                  >
                    {d.dayShort}
                  </AppText>
                  <AppText
                    variant="label"
                    tabular
                    color={active ? '#FFFFFF' : colors.textPrimary}
                  >
                    {d.dayNumber}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {/* KPI Strip */}
      <View style={styles.kpiRow}>
        <AppCard style={styles.kpiCard}>
          <AppText variant="h2" tabular testID="kpi-active-count">
            {metrics.activeCount}
          </AppText>
          <AppText variant="caption">Aktif</AppText>
        </AppCard>
        <AppCard style={styles.kpiCard}>
          <AppText variant="h2" tabular color={colors.success}>
            {metrics.completedCount}
          </AppText>
          <AppText variant="caption">Tamamlanan</AppText>
        </AppCard>
        <AppCard style={styles.kpiCard}>
          <AppText variant="h3" tabular color={colors.brandAccent}>
            {formatCurrencyTRY(metrics.estimatedRevenue)}
          </AppText>
          <AppText variant="caption">Tahmini Ciro</AppText>
        </AppCard>
      </View>

      {metrics.nextAppointment ? (
        <AppCard style={[styles.nextCard, { borderLeftColor: colors.brandAccent }]}>
          <AppText variant="eyebrow">Sıradaki Müşteri</AppText>
          <AppText variant="h3">{metrics.nextAppointment.customerFullName}</AppText>
          <AppText variant="bodyMuted">
            {metrics.nextAppointment.serviceName} ·{' '}
            {formatAppointmentDateTime(metrics.nextAppointment.startAt)}
          </AppText>
        </AppCard>
      ) : null}

      <AppText variant="h3">Randevular ({appointments.length})</AppText>
    </View>
  );

  const renderItem = ({ item }: { item: AppointmentItem }) => {
    const canManage =
      item.status === AppointmentStatus.Confirmed || item.status === AppointmentStatus.Pending;

    return (
      <AppCard style={styles.apptCard}>
        <View style={styles.cardTop}>
          <View style={styles.flex}>
            <AppText variant="h3">{item.customerFullName}</AppText>
            <AppText variant="bodyMuted">
              {item.serviceName} · {item.staffFullName}
            </AppText>
          </View>
          {renderStatusBadge(item.status, item.statusName)}
        </View>

        <View style={styles.metaRow}>
          <Clock size={13} color={colors.brandAccent} />
          <AppText variant="caption" tabular>
            {formatAppointmentDateTime(item.startAt)} · {formatCurrencyTRY(item.priceSnapshot)}
          </AppText>
        </View>

        {item.customerPhoneNumber ? (
          <View style={styles.metaRow}>
            <Phone size={13} color={colors.textSecondary} />
            <AppText variant="caption" tabular>
              {item.customerPhoneNumber}
            </AppText>
          </View>
        ) : null}

        {canManage ? (
          <View style={styles.actionRow}>
            <AppButton
              testID={`complete-appt-${item.id}`}
              title="Tamamlandı"
              variant="primary"
              size="sm"
              style={styles.flex}
              loading={statusMutation.isPending}
              leftIcon={<Check size={14} color={colors.brandPrimaryText} />}
              onPress={() =>
                statusMutation.mutate({
                  appointmentId: item.id,
                  newStatus: AppointmentStatus.Completed,
                })
              }
            />
            <AppButton
              testID={`noshow-appt-${item.id}`}
              title="Gelmedi"
              variant="secondary"
              size="sm"
              leftIcon={<UserX size={14} color={colors.warning} />}
              onPress={() =>
                statusMutation.mutate({
                  appointmentId: item.id,
                  newStatus: AppointmentStatus.NoShow,
                })
              }
            />
            <AppButton
              testID={`cancel-appt-${item.id}`}
              title="İptal"
              variant="ghost"
              size="sm"
              leftIcon={<X size={14} color={colors.danger} />}
              onPress={() =>
                statusMutation.mutate({
                  appointmentId: item.id,
                  newStatus: AppointmentStatus.Cancelled,
                })
              }
            />
          </View>
        ) : null}
      </AppCard>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]} edges={['top']}>
      <FlashList
        data={appointments}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.brandAccent}
          />
        }
        renderItem={renderItem}
        ListEmptyComponent={
          !isLoading ? (
            <EmptyState
              icon={<Calendar size={26} color={colors.brandAccent} />}
              title="Randevu bulunmuyor"
              description="Seçili gün için henüz kayıtlı randevu yok."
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
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  headerContainer: {
    gap: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
  },
  titleBlock: { gap: 4 },
  chipRow: { flexDirection: 'row', gap: SPACING.sm },
  branchChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  dateChip: {
    width: 58,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
  },
  kpiRow: { flexDirection: 'row', gap: SPACING.sm },
  kpiCard: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: SPACING.md },
  nextCard: { borderLeftWidth: 3, gap: 4 },
  apptCard: { gap: SPACING.sm, marginBottom: SPACING.md },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
});
