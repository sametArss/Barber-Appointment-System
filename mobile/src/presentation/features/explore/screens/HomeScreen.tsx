import React from 'react';
import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  CalendarClock,
  MapPin,
  Search,
  Scissors,
} from 'lucide-react-native';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import { bookingRepository } from '@/data/repositories/booking.repository';
import type { BranchSummary } from '@/domain/entities/booking';
import { AppointmentStatus } from '@/types/booking';
import {
  AppBadge,
  AppCard,
  AppText,
  EmptyState,
  MakasLogo,
} from '@/presentation/design-system';
import { BranchCard } from '@/presentation/features/explore/components/BranchCard';
import {
  QUERY_KEYS,
  useNearbyBranches,
  useUserLocation,
} from '@/presentation/features/explore/hooks/useNearbyBranches';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export interface HomeScreenProps {
  onOpenExplore: () => void;
  onOpenBranch: (branch: BranchSummary) => void;
  onOpenAppointments: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onOpenExplore,
  onOpenBranch,
  onOpenAppointments,
}) => {
  const { colors } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const { coords, locationLabel } = useUserLocation();

  const {
    data: branches = [],
    isLoading,
    isRefetching,
    refetch,
  } = useNearbyBranches({
    latitude: coords.latitude,
    longitude: coords.longitude,
    pageNumber: 1,
    pageSize: 12,
  });

  const { data: myAppointments = [] } = useQuery({
    queryKey: QUERY_KEYS.myAppointments(),
    queryFn: () => bookingRepository.getMyAppointments(),
  });

  const nextAppointment = myAppointments.find(
    (a) =>
      (a.status === AppointmentStatus.Confirmed || a.status === AppointmentStatus.Pending) &&
      new Date(a.startAt).getTime() >= Date.now(),
  );

  const firstName = user?.fullName?.split(' ')[0] ?? 'Misafir';

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <View style={styles.topBar}>
        <MakasLogo size="sm" />
        <View style={styles.topRight}>
          <View style={[styles.locChip, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
            <MapPin size={13} color={colors.brandAccent} />
            <AppText variant="caption">{locationLabel}</AppText>
          </View>
          <Pressable
            onPress={onOpenAppointments}
            style={[styles.iconBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
            accessibilityLabel="Randevular ve bildirimler"
          >
            <Bell size={18} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      <View style={styles.heroBlock}>
        <AppText variant="eyebrow">Berber, Kuaför ve Bakım Stüdyoları</AppText>
        <AppText variant="display">Merhaba {firstName}, tarzını seç.</AppText>
      </View>

      <Pressable
        onPress={onOpenExplore}
        style={[
          styles.searchTrigger,
          { backgroundColor: colors.bgSurface, borderColor: colors.border },
        ]}
        testID="home-search-trigger"
      >
        <Search size={18} color={colors.textSecondary} />
        <AppText variant="bodyMuted" style={styles.flex}>
          Salon, ilçe veya hizmet ara...
        </AppText>
        <AppBadge label="Keşfet" variant="accent" />
      </Pressable>

      {nextAppointment ? (
        <Pressable onPress={onOpenAppointments}>
          <AppCard style={[styles.upcomingCard, { borderLeftColor: colors.brandAccent }]}>
            <View style={styles.upcomingRow}>
              <CalendarClock size={18} color={colors.brandAccent} />
              <AppText variant="eyebrow">Yaklaşan Randevun</AppText>
            </View>
            <AppText variant="h3">{nextAppointment.branchName}</AppText>
            <AppText variant="bodyMuted">
              {nextAppointment.serviceName} · {nextAppointment.staffFullName}
            </AppText>
          </AppCard>
        </Pressable>
      ) : null}

      <View style={styles.sectionHeader}>
        <AppText variant="h3">Yakınındaki Stüdyolar</AppText>
        <Pressable onPress={onOpenExplore} hitSlop={8}>
          <AppText variant="label" color={colors.brandAccent}>
            Tümünü gör
          </AppText>
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]} edges={['top']}>
      <FlashList
        data={branches}
        keyExtractor={(item) => item.branchId}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.brandAccent}
          />
        }
        renderItem={({ item }) => <BranchCard branch={item} onPress={onOpenBranch} />}
        ListEmptyComponent={
          !isLoading ? (
            <EmptyState
              icon={<Scissors size={26} color={colors.brandAccent} />}
              title="Yakınında salon bulunamadı"
              description="Keşfet ekranından farklı bir şehir veya ilçe arayabilirsin."
              actionLabel="Keşfet'e Git"
              onAction={onOpenExplore}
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
    gap: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  locChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBlock: {
    gap: SPACING.xs,
  },
  searchTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    minHeight: 50,
    paddingHorizontal: SPACING.md + 2,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  upcomingCard: {
    borderLeftWidth: 3,
    gap: 4,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
