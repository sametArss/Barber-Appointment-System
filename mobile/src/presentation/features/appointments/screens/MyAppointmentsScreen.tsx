import React, { useMemo, useRef, useState } from 'react';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, Scissors, Star, User } from 'lucide-react-native';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppError } from '@/core/error/AppError';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import { customerRepository } from '@/data/repositories/customer.repository';
import {
  formatCurrencyTRY,
  type AppointmentItem,
} from '@/domain/entities/booking';
import type { ICustomerRepository } from '@/domain/repositories/ICustomerRepository';
import {
  canCancelAppointment,
  canReviewAppointment,
  formatAppointmentDateTime,
  partitionAppointments,
  type AppointmentFilterTab,
} from '@/domain/usecases/appointmentFilters';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppInput,
  AppText,
  EmptyState,
} from '@/presentation/design-system';
import { QUERY_KEYS } from '@/presentation/features/explore/hooks/useNearbyBranches';
import { useAppTheme } from '@/presentation/store/useThemeStore';
import { AppointmentStatus } from '@/types/booking';

export interface MyAppointmentsScreenProps {
  onOpenExplore?: () => void;
  repository?: ICustomerRepository;
}

export const MyAppointmentsScreen: React.FC<MyAppointmentsScreenProps> = ({
  onOpenExplore,
  repository = customerRepository,
}) => {
  const { colors } = useAppTheme();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<AppointmentFilterTab>('upcoming');
  const [cancelTarget, setCancelTarget] = useState<AppointmentItem | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [reviewTarget, setReviewTarget] = useState<AppointmentItem | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const cancelSheetRef = useRef<BottomSheet>(null);
  const reviewSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['48%'], []);

  const {
    data: appointments = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.myAppointments(),
    queryFn: () => repository.getMyAppointments(),
  });

  const partitioned = useMemo(() => partitionAppointments(appointments), [appointments]);
  const currentList = partitioned[activeTab];

  const cancelMutation = useMutation({
    mutationFn: () =>
      repository.cancelAppointment({
        appointmentId: cancelTarget!.id,
        reason: cancelReason.trim() || 'Müşteri tarafından iptal edildi.',
      }),
    onSuccess: () => {
      setActionError(null);
      setCancelReason('');
      setCancelTarget(null);
      cancelSheetRef.current?.close();
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myAppointments() });
    },
    onError: (err) => {
      const appErr = err instanceof AppError ? err : null;
      setActionError(appErr?.message ?? 'Randevu iptal edilemedi.');
    },
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      repository.createReview({
        appointmentId: reviewTarget!.id,
        rating,
        comment: comment.trim() || null,
      }),
    onSuccess: () => {
      setActionError(null);
      setComment('');
      setRating(5);
      setReviewTarget(null);
      reviewSheetRef.current?.close();
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myAppointments() });
    },
    onError: (err) => {
      const appErr = err instanceof AppError ? err : null;
      setActionError(appErr?.message ?? 'Değerlendirme gönderilemedi.');
    },
  });

  const getStatusBadge = (item: AppointmentItem) => {
    switch (item.status) {
      case AppointmentStatus.Confirmed:
        return <AppBadge label="Onaylandı" variant="success" />;
      case AppointmentStatus.Pending:
        return <AppBadge label="Bekliyor" variant="warning" />;
      case AppointmentStatus.Completed:
        return <AppBadge label="Tamamlandı" variant="accent" />;
      case AppointmentStatus.Cancelled:
        return <AppBadge label="İptal Edildi" variant="danger" />;
      case AppointmentStatus.NoShow:
        return <AppBadge label="Gelmedi" variant="danger" />;
      default:
        return <AppBadge label={item.statusName} variant="default" />;
    }
  };

  const renderItem = ({ item }: { item: AppointmentItem }) => {
    const showCancel = canCancelAppointment(item);
    const showReview = canReviewAppointment(item);

    return (
      <AppCard style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.flex}>
            <AppText variant="h3">{item.branchName}</AppText>
            <AppText variant="bodyMuted">{item.serviceName}</AppText>
          </View>
          {getStatusBadge(item)}
        </View>

        <View style={styles.metaRow}>
          <User size={14} color={colors.textSecondary} />
          <AppText variant="caption">{item.staffFullName}</AppText>
        </View>

        <View style={styles.metaRow}>
          <Clock size={14} color={colors.brandAccent} />
          <AppText variant="caption" tabular>
            {formatAppointmentDateTime(item.startAt)} · {item.durationSnapshot} dk
          </AppText>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.cardBottom}>
          <AppText variant="h3" tabular>
            {formatCurrencyTRY(item.priceSnapshot)}
          </AppText>

          <View style={styles.actionsRow}>
            {showCancel ? (
              <AppButton
                testID={`cancel-btn-${item.id}`}
                title="İptal Et"
                variant="secondary"
                size="sm"
                onPress={() => {
                  setActionError(null);
                  setCancelTarget(item);
                  cancelSheetRef.current?.expand();
                }}
              />
            ) : null}

            {showReview ? (
              <AppButton
                testID={`review-btn-${item.id}`}
                title="Değerlendir"
                variant="accent"
                size="sm"
                onPress={() => {
                  setActionError(null);
                  setRating(5);
                  setComment('');
                  setReviewTarget(item);
                  reviewSheetRef.current?.expand();
                }}
              />
            ) : null}
          </View>
        </View>
      </AppCard>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]} edges={['top']}>
      <View style={styles.header}>
        <AppText variant="eyebrow">Randevu Takibi</AppText>
        <AppText variant="display">Randevularım</AppText>
      </View>

      {/* Segmented Control */}
      <View style={styles.tabsWrapper}>
        <View style={[styles.tabBar, { backgroundColor: colors.bgMuted }]}>
          {(
            [
              { id: 'upcoming', label: `Yaklaşan (${partitioned.upcoming.length})` },
              { id: 'past', label: `Geçmiş (${partitioned.past.length})` },
              { id: 'cancelled', label: `İptal (${partitioned.cancelled.length})` },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                testID={`appointments-tab-${tab.id}`}
                onPress={() => setActiveTab(tab.id)}
                style={[styles.tabItem, active && { backgroundColor: colors.bgSurface }]}
              >
                <AppText
                  variant="caption"
                  color={active ? colors.textPrimary : colors.textSecondary}
                >
                  {tab.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlashList
        data={currentList}
        keyExtractor={(item) => item.id}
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
              icon={
                activeTab === 'upcoming' ? (
                  <Calendar size={26} color={colors.brandAccent} />
                ) : (
                  <Scissors size={26} color={colors.brandAccent} />
                )
              }
              title={
                activeTab === 'upcoming'
                  ? 'Yaklaşan randevun yok'
                  : activeTab === 'past'
                    ? 'Tamamlanmış randevun yok'
                    : 'İptal edilmiş randevun yok'
              }
              description="Yakınındaki stüdyoları keşfedip saniyeler içinde yeni randevu alabilirsin."
              actionLabel={activeTab === 'upcoming' && onOpenExplore ? 'Salonları Keşfet' : undefined}
              onAction={onOpenExplore}
            />
          ) : null
        }
      />

      {/* İptal Onay Bottom Sheet */}
      <BottomSheet
        ref={cancelSheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        onClose={() => setCancelTarget(null)}
        backgroundStyle={{ backgroundColor: colors.bgSurface }}
        handleIndicatorStyle={{ backgroundColor: colors.borderStrong }}
        backdropComponent={(props) => (
          <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} />
        )}
      >
        <BottomSheetView style={styles.sheetContent}>
          <AppText variant="h3">Randevuyu İptal Et</AppText>
          <AppText variant="bodyMuted">
            {cancelTarget?.branchName} · {cancelTarget?.serviceName} randevunuzu iptal etmek
            istediğinize emin misiniz?
          </AppText>
          {actionError ? (
            <AppText variant="caption" color={colors.danger}>
              {actionError}
            </AppText>
          ) : null}
          <AppInput
            label="İptal Nedeni (İsteğe Bağlı)"
            placeholder="Örn: Programım değişti"
            value={cancelReason}
            onChangeText={setCancelReason}
          />
          <View style={styles.sheetActions}>
            <AppButton
              title="Vazgeç"
              variant="secondary"
              style={styles.flex}
              onPress={() => cancelSheetRef.current?.close()}
            />
            <AppButton
              testID="confirm-cancel-btn"
              title="İptali Onayla"
              variant="danger"
              style={styles.flex}
              loading={cancelMutation.isPending}
              onPress={() => cancelMutation.mutate()}
            />
          </View>
        </BottomSheetView>
      </BottomSheet>

      {/* 5 Yıldız Yorum Bottom Sheet */}
      <BottomSheet
        ref={reviewSheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        onClose={() => setReviewTarget(null)}
        backgroundStyle={{ backgroundColor: colors.bgSurface }}
        handleIndicatorStyle={{ backgroundColor: colors.borderStrong }}
        backdropComponent={(props) => (
          <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} />
        )}
      >
        <BottomSheetView style={styles.sheetContent}>
          <AppText variant="h3">Deneyimini Değerlendir</AppText>
          <AppText variant="bodyMuted">
            {reviewTarget?.branchName} · {reviewTarget?.staffFullName}
          </AppText>

          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable
                key={star}
                testID={`star-${star}`}
                onPress={() => setRating(star)}
                hitSlop={6}
              >
                <Star
                  size={30}
                  color={colors.brandAccent}
                  fill={star <= rating ? colors.brandAccent : 'transparent'}
                />
              </Pressable>
            ))}
          </View>

          {actionError ? (
            <AppText variant="caption" color={colors.danger}>
              {actionError}
            </AppText>
          ) : null}

          <AppInput
            label="Yorumun (İsteğe Bağlı)"
            placeholder="Hizmet kalitesi ve ortam nasıldı?"
            value={comment}
            onChangeText={setComment}
            multiline
          />

          <AppButton
            testID="submit-review-btn"
            title="Değerlendirmeyi Gönder"
            variant="primary"
            fullWidth
            loading={reviewMutation.isPending}
            onPress={() => reviewMutation.mutate()}
          />
        </BottomSheetView>
      </BottomSheet>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    gap: 4,
  },
  tabsWrapper: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  tabBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: RADIUS.md,
    gap: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  divider: {
    height: 1,
    width: '100%',
    marginVertical: 4,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  sheetContent: {
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.xs,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.xs,
  },
});
