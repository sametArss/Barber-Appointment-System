import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Scissors,
  User,
} from 'lucide-react-native';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppError } from '@/core/error/AppError';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import { bookingRepository } from '@/data/repositories/booking.repository';
import {
  buildUpcomingDates,
  formatCurrencyTRY,
  formatSlotTime,
  groupSlotsByPeriod,
  type AppointmentItem,
  type TimeSlot,
} from '@/domain/entities/booking';
import type { IBookingRepository } from '@/domain/repositories/IBookingRepository';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppText,
  EmptyState,
  MakasLoader,
} from '@/presentation/design-system';
import { QUERY_KEYS } from '@/presentation/features/explore/hooks/useNearbyBranches';
import { useBookingDraftStore } from '@/presentation/store/useBookingDraftStore';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export interface BookingWizardScreenProps {
  branchId: string;
  onBack: () => void;
  onCompleteNavigateAppointments: () => void;
  repository?: IBookingRepository;
}

export const BookingWizardScreen: React.FC<BookingWizardScreenProps> = ({
  branchId,
  onBack,
  onCompleteNavigateAppointments,
  repository = bookingRepository,
}) => {
  const { colors } = useAppTheme();
  const queryClient = useQueryClient();

  const {
    branchName,
    step,
    selectedService,
    selectedStaff,
    selectedDate,
    selectedSlot,
    conflictNotice,
    initBooking,
    setStep,
    selectService,
    selectStaff,
    selectDate,
    selectSlot,
    handleSlotConflict,
  } = useBookingDraftStore();

  const [createdAppointment, setCreatedAppointment] = useState<AppointmentItem | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (useBookingDraftStore.getState().branchId !== branchId) {
      initBooking(branchId);
    }
  }, [branchId, initBooking]);

  const upcomingDates = useMemo(() => buildUpcomingDates(14), []);

  const { data: services = [], isLoading: servicesLoading } = useQuery({
    queryKey: QUERY_KEYS.branchServices(branchId),
    queryFn: () => repository.getBranchServices(branchId),
  });

  const { data: staffList = [], isLoading: staffLoading } = useQuery({
    queryKey: QUERY_KEYS.branchStaff(branchId),
    queryFn: () => repository.getBranchStaff(branchId),
  });

  const eligibleStaff = useMemo(() => {
    if (!selectedService) return staffList;
    const filtered = staffList.filter(
      (s) =>
        !s.assignedServiceIds ||
        s.assignedServiceIds.length === 0 ||
        s.assignedServiceIds.includes(selectedService.serviceId),
    );
    return filtered.length > 0 ? filtered : staffList;
  }, [staffList, selectedService]);

  const slotsEnabled = Boolean(branchId && selectedStaff?.id && selectedService?.serviceId && selectedDate);

  const {
    data: slots = [],
    isLoading: slotsLoading,
    isFetching: slotsFetching,
  } = useQuery({
    queryKey: QUERY_KEYS.availableSlots(
      branchId,
      selectedStaff?.id ?? '',
      selectedService?.serviceId ?? '',
      selectedDate,
    ),
    queryFn: () =>
      repository.getAvailableSlots({
        branchId,
        staffProfileId: selectedStaff!.id,
        serviceId: selectedService!.serviceId,
        date: selectedDate,
      }),
    enabled: slotsEnabled && step >= 3,
  });

  const groupedSlots = useMemo(() => groupSlotsByPeriod(slots), [slots]);

  const createMutation = useMutation({
    mutationFn: () =>
      repository.createAppointment({
        branchId,
        staffProfileId: selectedStaff!.id,
        serviceId: selectedService!.serviceId,
        startAt: selectedSlot!.startAtUtc,
      }),
    onSuccess: (appointment) => {
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setCreatedAppointment(appointment);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myAppointments() });
    },
    onError: (error) => {
      const appErr = error instanceof AppError ? error : null;

      // 409 Conflict (Slot çakışması): Adım 3'e otomatik geri dön ve müsait saatleri yenile
      if (appErr?.statusCode === 409) {
        if (Platform.OS !== 'web') {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }
        handleSlotConflict(
          'Seçtiğiniz saat az önce başka bir müşteri tarafından alındı. Güncel müsait saatler yenilendi.',
        );
        void queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.availableSlots(
            branchId,
            selectedStaff?.id ?? '',
            selectedService?.serviceId ?? '',
            selectedDate,
          ),
        });
        return;
      }

      setSubmitError(appErr?.message ?? 'Randevu oluşturulamadı. Lütfen tekrar deneyin.');
    },
  });

  const handleBackStep = () => {
    setSubmitError(null);
    if (step > 1) {
      setStep((step - 1) as 1 | 2 | 3);
    } else {
      onBack();
    }
  };

  if (createdAppointment) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
        <View style={styles.successContainer}>
          <AppCard style={styles.successCard}>
            <CheckCircle2 size={48} color={colors.success} />
            <AppText variant="eyebrow">Randevu Onaylandı</AppText>
            <AppText variant="h2" style={styles.center}>
              Yeriniz ayrıldı!
            </AppText>
            <AppText variant="bodyMuted" style={styles.center}>
              {createdAppointment.branchName} · {createdAppointment.serviceName} (
              {createdAppointment.staffFullName})
            </AppText>
            <AppBadge
              label={`${formatCurrencyTRY(createdAppointment.priceSnapshot)} · Salonda Ödeme`}
              variant="accent"
            />
            <AppButton
              testID="booking-success-appointments-btn"
              title="Randevularıma Git"
              variant="primary"
              fullWidth
              onPress={onCompleteNavigateAppointments}
              style={styles.mtMd}
            />
          </AppCard>
        </View>
      </SafeAreaView>
    );
  }

  const renderSlotGroup = (title: string, items: TimeSlot[]) => {
    if (items.length === 0) return null;
    return (
      <View style={styles.slotGroup}>
        <AppText variant="label" color={colors.textSecondary}>
          {title}
        </AppText>
        <View style={styles.slotGrid}>
          {items.map((slot) => {
            const active = selectedSlot?.startAtUtc === slot.startAtUtc;
            return (
              <Pressable
                key={slot.startAtUtc}
                testID={`slot-${formatSlotTime(slot.startTime)}`}
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
                  selectSlot(slot);
                }}
                style={[
                  styles.slotChip,
                  {
                    backgroundColor: active ? colors.brandPrimary : colors.bgSurface,
                    borderColor: active ? colors.brandPrimary : colors.border,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  tabular
                  color={active ? colors.brandPrimaryText : colors.textPrimary}
                >
                  {formatSlotTime(slot.startTime)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      {/* Header & Progress Bar */}
      <View style={styles.header}>
        <Pressable onPress={handleBackStep} style={styles.backBtn} hitSlop={8}>
          <ArrowLeft size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.flex}>
          <AppText variant="eyebrow">Adım {step} / 4</AppText>
          <AppText variant="h3" numberOfLines={1}>
            {branchName ?? 'Randevu Oluştur'}
          </AppText>
        </View>
      </View>

      <View style={[styles.progressTrack, { backgroundColor: colors.bgMuted }]}>
        <View
          style={[
            styles.progressFill,
            { backgroundColor: colors.brandAccent, width: `${(step / 4) * 100}%` },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* STEP 1: Hizmet Seçimi */}
        {step === 1 ? (
          <View style={styles.stepBlock}>
            <AppText variant="h2">Hangi hizmeti almak istersin?</AppText>
            {servicesLoading ? (
              <MakasLoader label="Hizmetler yükleniyor..." />
            ) : (
              services.map((srv) => {
                const active = selectedService?.id === srv.id;
                return (
                  <Pressable
                    key={srv.id}
                    testID={`service-option-${srv.serviceId}`}
                    onPress={() => {
                      selectService(srv);
                      setStep(2);
                    }}
                  >
                    <AppCard
                      style={[
                        styles.optionCard,
                        active && { borderColor: colors.brandAccent },
                      ]}
                    >
                      <View style={styles.flex}>
                        <AppText variant="h3">{srv.serviceName}</AppText>
                        <AppText variant="caption" tabular>
                          {srv.finalDurationMinutes} dk
                        </AppText>
                      </View>
                      <AppText variant="h3" tabular>
                        {formatCurrencyTRY(srv.finalPrice)}
                      </AppText>
                    </AppCard>
                  </Pressable>
                );
              })
            )}
          </View>
        ) : null}

        {/* STEP 2: Berber Seçimi */}
        {step === 2 ? (
          <View style={styles.stepBlock}>
            <AppText variant="h2">Berberini seç</AppText>
            {staffLoading ? (
              <MakasLoader label="Ekip yükleniyor..." />
            ) : (
              eligibleStaff.map((member) => {
                const active = selectedStaff?.id === member.id;
                return (
                  <Pressable
                    key={member.id}
                    testID={`staff-option-${member.id}`}
                    onPress={() => {
                      selectStaff(member);
                      setStep(3);
                    }}
                  >
                    <AppCard
                      style={[
                        styles.optionCard,
                        active && { borderColor: colors.brandAccent },
                      ]}
                    >
                      <View style={[styles.avatar, { backgroundColor: colors.bgMuted }]}>
                        <User size={20} color={colors.brandAccent} />
                      </View>
                      <View style={styles.flex}>
                        <AppText variant="h3">{member.fullName}</AppText>
                        {member.biography ? (
                          <AppText variant="caption" numberOfLines={2}>
                            {member.biography}
                          </AppText>
                        ) : null}
                      </View>
                    </AppCard>
                  </Pressable>
                );
              })
            )}
          </View>
        ) : null}

        {/* STEP 3: Tarih & Canlı Saat Seçimi */}
        {step === 3 ? (
          <View style={styles.stepBlock}>
            <AppText variant="h2">Tarih ve saat seç</AppText>

            {conflictNotice ? (
              <View
                testID="booking-conflict-banner"
                style={[
                  styles.conflictBanner,
                  { backgroundColor: colors.warningBg, borderColor: colors.warning },
                ]}
              >
                <AlertTriangle size={18} color={colors.warning} />
                <AppText variant="caption" color={colors.warning} style={styles.flex}>
                  {conflictNotice}
                </AppText>
              </View>
            ) : null}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateStrip}>
              {upcomingDates.map((d) => {
                const active = selectedDate === d.isoDate;
                return (
                  <Pressable
                    key={d.isoDate}
                    onPress={() => selectDate(d.isoDate)}
                    style={[
                      styles.dateCard,
                      {
                        backgroundColor: active ? colors.brandPrimary : colors.bgSurface,
                        borderColor: active ? colors.brandPrimary : colors.border,
                      },
                    ]}
                  >
                    <AppText
                      variant="caption"
                      color={active ? colors.brandPrimaryText : colors.textSecondary}
                    >
                      {d.dayShort}
                    </AppText>
                    <AppText
                      variant="h3"
                      tabular
                      color={active ? colors.brandPrimaryText : colors.textPrimary}
                    >
                      {d.dayNumber}
                    </AppText>
                    <AppText
                      variant="caption"
                      color={active ? colors.brandPrimaryText : colors.textSecondary}
                    >
                      {d.monthShort}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>

            {slotsLoading || slotsFetching ? (
              <MakasLoader label="Müsait saatler kontrol ediliyor..." />
            ) : slots.length === 0 ? (
              <EmptyState
                icon={<Clock size={24} color={colors.brandAccent} />}
                title="Bu tarihte müsait saat yok"
                description="Lütfen başka bir gün veya berber seçin."
              />
            ) : (
              <View style={styles.slotsWrapper}>
                {renderSlotGroup('Sabah', groupedSlots.morning)}
                {renderSlotGroup('Öğle', groupedSlots.afternoon)}
                {renderSlotGroup('Akşam', groupedSlots.evening)}
              </View>
            )}

            <AppButton
              testID="booking-continue-summary-btn"
              title="Özete Geç"
              variant="primary"
              size="lg"
              fullWidth
              disabled={!selectedSlot}
              onPress={() => setStep(4)}
              style={styles.mtMd}
            />
          </View>
        ) : null}

        {/* STEP 4: Özet & Onay */}
        {step === 4 && selectedService && selectedStaff && selectedSlot ? (
          <View style={styles.stepBlock}>
            <AppText variant="h2">Randevu özeti</AppText>

            {submitError ? (
              <View
                testID="booking-submit-error"
                style={[
                  styles.conflictBanner,
                  { backgroundColor: colors.dangerBg, borderColor: colors.danger },
                ]}
              >
                <AppText variant="caption" color={colors.danger} style={styles.flex}>
                  {submitError}
                </AppText>
              </View>
            ) : null}

            <AppCard style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Scissors size={16} color={colors.brandAccent} />
                <AppText variant="bodyMedium" style={styles.flex}>
                  {selectedService.serviceName}
                </AppText>
                <AppText variant="bodyMedium" tabular>
                  {formatCurrencyTRY(selectedService.finalPrice)}
                </AppText>
              </View>

              <View style={styles.summaryRow}>
                <User size={16} color={colors.brandAccent} />
                <AppText variant="bodyMuted" style={styles.flex}>
                  {selectedStaff.fullName}
                </AppText>
              </View>

              <View style={styles.summaryRow}>
                <Calendar size={16} color={colors.brandAccent} />
                <AppText variant="bodyMuted" tabular style={styles.flex}>
                  {selectedDate} · {formatSlotTime(selectedSlot.startTime)} –{' '}
                  {formatSlotTime(selectedSlot.endTime)}
                </AppText>
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.summaryRow}>
                <AppText variant="label" style={styles.flex}>
                  Ödeme Yöntemi
                </AppText>
                <AppBadge label="Salonda Ödeme" variant="accent" />
              </View>
            </AppCard>

            <AppButton
              testID="booking-confirm-btn"
              title="Randevuyu Onayla"
              variant="primary"
              size="lg"
              fullWidth
              loading={createMutation.isPending}
              onPress={() => {
                setSubmitError(null);
                createMutation.mutate();
              }}
            />
          </View>
        ) : null}
      </ScrollView>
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
  progressTrack: { height: 3, width: '100%' },
  progressFill: { height: '100%' },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xxxl },
  stepBlock: { gap: SPACING.md },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conflictBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  dateStrip: { marginVertical: SPACING.xs },
  dateCard: {
    width: 66,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
    marginRight: SPACING.sm,
  },
  slotsWrapper: { gap: SPACING.lg },
  slotGroup: { gap: SPACING.sm },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  slotChip: {
    minWidth: 74,
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  summaryCard: { gap: SPACING.md },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm + 2 },
  divider: { height: 1, width: '100%' },
  mtMd: { marginTop: SPACING.md },
  successContainer: { flex: 1, justifyContent: 'center', padding: SPACING.xl },
  successCard: { alignItems: 'center', gap: SPACING.md },
  center: { textAlign: 'center' },
});
