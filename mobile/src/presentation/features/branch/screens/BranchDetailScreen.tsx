import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import {
  ArrowLeft,
  CalendarPlus,
  Clock,
  Heart,
  MapPin,
  Navigation,
  Scissors,
  Star,
  User,
} from 'lucide-react-native';
import {
  Dimensions,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { resolveMediaUrl } from '@/core/config/env';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import { bookingRepository } from '@/data/repositories/booking.repository';
import { searchRepository } from '@/data/repositories/search.repository';
import {
  formatCurrencyTRY,
  type BranchServiceItem,
} from '@/domain/entities/booking';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppText,
  EmptyState,
  MakasLoader,
} from '@/presentation/design-system';
import { QUERY_KEYS } from '@/presentation/features/explore/hooks/useNearbyBranches';
import { useAppTheme } from '@/presentation/store/useThemeStore';

const SCREEN_WIDTH = Dimensions.get('window').width;

export interface BranchDetailScreenProps {
  branchId: string;
  onBack: () => void;
  onStartBooking: (branchId: string, branchName: string, preselectedService?: BranchServiceItem) => void;
}

type DetailTab = 'services' | 'staff' | 'reviews';

export const BranchDetailScreen: React.FC<BranchDetailScreenProps> = ({
  branchId,
  onBack,
  onStartBooking,
}) => {
  const { colors } = useAppTheme();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<DetailTab>('services');

  const { data: branch, isLoading: branchLoading } = useQuery({
    queryKey: QUERY_KEYS.branchDetail(branchId),
    queryFn: () => searchRepository.getBranch(branchId),
  });

  const { data: services = [] } = useQuery({
    queryKey: QUERY_KEYS.branchServices(branchId),
    queryFn: () => bookingRepository.getBranchServices(branchId),
  });

  const { data: staff = [] } = useQuery({
    queryKey: QUERY_KEYS.branchStaff(branchId),
    queryFn: () => bookingRepository.getBranchStaff(branchId),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: QUERY_KEYS.branchReviews(branchId),
    queryFn: () => bookingRepository.getBranchReviews(branchId),
  });

  const { data: gallery = [] } = useQuery({
    queryKey: QUERY_KEYS.branchGallery(branchId),
    queryFn: () => bookingRepository.getBranchGallery(branchId),
  });

  const { data: favoriteIds = [] } = useQuery({
    queryKey: QUERY_KEYS.myFavoriteIds(),
    queryFn: () => bookingRepository.getMyFavoriteBranchIds(),
  });

  const isFavorited = favoriteIds.includes(branchId);

  const toggleFavMutation = useMutation({
    mutationFn: () => bookingRepository.toggleFavorite(branchId),
    onMutate: () => {
      if (Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myFavoriteIds() });
    },
  });

  const galleryUrls = useMemo(() => {
    const urls = gallery
      .map((item) => resolveMediaUrl(item.url))
      .filter((u): u is string => Boolean(u));
    if (urls.length === 0 && branch?.coverImageUrl) {
      const cover = resolveMediaUrl(branch.coverImageUrl);
      if (cover) urls.push(cover);
    }
    return urls;
  }, [gallery, branch?.coverImageUrl]);

  const minPrice = useMemo(() => {
    if (services.length === 0) return null;
    return Math.min(...services.map((s) => s.finalPrice));
  }, [services]);

  const openDirections = () => {
    if (!branch) return;
    const url =
      Platform.OS === 'ios'
        ? `maps://app?daddr=${branch.latitude},${branch.longitude}`
        : `https://www.google.com/maps/dir/?api=1&destination=${branch.latitude},${branch.longitude}`;
    void Linking.openURL(url);
  };

  if (branchLoading && !branch) {
    return <MakasLoader label="Stüdyo detayları yükleniyor..." />;
  }

  if (!branch) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
        <EmptyState
          title="Stüdyo bulunamadı"
          description="Bu şube şu anda erişilebilir değil."
          actionLabel="Geri Dön"
          onAction={onBack}
        />
      </SafeAreaView>
    );
  }

  return (
    <View style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Hero Gallery */}
        <View style={[styles.galleryBox, { backgroundColor: colors.bgMuted }]}>
          {galleryUrls.length > 0 ? (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
              {galleryUrls.map((uri) => (
                <Image
                  key={uri}
                  source={{ uri }}
                  style={{ width: SCREEN_WIDTH, height: 260 }}
                  contentFit="cover"
                />
              ))}
            </ScrollView>
          ) : (
            <View style={styles.galleryPlaceholder}>
              <Scissors size={38} color={colors.textTertiary} />
            </View>
          )}

          {/* Floating Header Buttons */}
          <SafeAreaView style={styles.floatingHeader} edges={['top']}>
            <Pressable
              onPress={onBack}
              style={[styles.circleBtn, { backgroundColor: colors.bgSurface }]}
              accessibilityLabel="Geri"
            >
              <ArrowLeft size={20} color={colors.textPrimary} />
            </Pressable>

            <Pressable
              onPress={() => toggleFavMutation.mutate()}
              style={[styles.circleBtn, { backgroundColor: colors.bgSurface }]}
              accessibilityLabel={isFavorited ? 'Favorilerden çıkar' : 'Favorilere ekle'}
            >
              <Heart
                size={20}
                color={isFavorited ? colors.danger : colors.textPrimary}
                fill={isFavorited ? colors.danger : 'transparent'}
              />
            </Pressable>
          </SafeAreaView>
        </View>

        {/* Main Info */}
        <View style={styles.body}>
          <View style={styles.titleSection}>
            <AppText variant="eyebrow">
              {branch.district}, {branch.city}
            </AppText>
            <AppText variant="display">{branch.businessName}</AppText>
            <AppText variant="bodyMuted">{branch.branchName}</AppText>

            <View style={styles.metaRow}>
              <View style={[styles.ratingPill, { backgroundColor: colors.brandAccentSoft }]}>
                <Star size={14} color={colors.brandAccent} fill={colors.brandAccent} />
                <AppText variant="label" color={colors.brandAccent} tabular>
                  {branch.averageRating ? branch.averageRating.toFixed(1) : 'Yeni'}
                </AppText>
                <AppText variant="caption" color={colors.brandAccent} tabular>
                  ({reviews.length || branch.totalReviewCount || 0})
                </AppText>
              </View>

              <Pressable
                onPress={openDirections}
                style={[styles.directionsBtn, { borderColor: colors.border, backgroundColor: colors.bgSurface }]}
              >
                <Navigation size={14} color={colors.textPrimary} />
                <AppText variant="caption">Yol Tarifi</AppText>
              </Pressable>
            </View>

            <View style={styles.addressRow}>
              <MapPin size={15} color={colors.textSecondary} />
              <AppText variant="caption" style={styles.flex}>
                {branch.address}
              </AppText>
            </View>
          </View>

          {/* Segmented Tabs */}
          <View style={[styles.tabBar, { backgroundColor: colors.bgMuted }]}>
            {(
              [
                { id: 'services', label: `Hizmetler (${services.length})` },
                { id: 'staff', label: `Ekip (${staff.length})` },
                { id: 'reviews', label: `Yorumlar (${reviews.length})` },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  style={[
                    styles.tabItem,
                    active && { backgroundColor: colors.bgSurface },
                  ]}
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

          {/* Tab Contents */}
          {activeTab === 'services' ? (
            <View style={styles.sectionList}>
              {services.map((srv) => (
                <AppCard key={srv.id} style={styles.serviceCard}>
                  <View style={styles.serviceInfo}>
                    <AppText variant="h3">{srv.serviceName}</AppText>
                    {srv.description ? (
                      <AppText variant="caption" numberOfLines={2}>
                        {srv.description}
                      </AppText>
                    ) : null}
                    <View style={styles.durationRow}>
                      <Clock size={12} color={colors.textSecondary} />
                      <AppText variant="caption" tabular>
                        {srv.finalDurationMinutes} dk
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.serviceAction}>
                    <AppText variant="h3" tabular>
                      {formatCurrencyTRY(srv.finalPrice)}
                    </AppText>
                    <AppButton
                      title="Seç"
                      variant="secondary"
                      size="sm"
                      onPress={() => onStartBooking(branchId, branch.businessName, srv)}
                    />
                  </View>
                </AppCard>
              ))}
              {services.length === 0 ? (
                <EmptyState title="Aktif hizmet bulunmuyor" />
              ) : null}
            </View>
          ) : null}

          {activeTab === 'staff' ? (
            <View style={styles.sectionList}>
              {staff.map((member) => (
                <AppCard key={member.id} style={styles.staffCard}>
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
                  <AppBadge label="Müsait" variant="success" />
                </AppCard>
              ))}
              {staff.length === 0 ? <EmptyState title="Henüz personel eklenmemiş" /> : null}
            </View>
          ) : null}

          {activeTab === 'reviews' ? (
            <View style={styles.sectionList}>
              {reviews.map((rev) => (
                <AppCard key={rev.id} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <AppText variant="label">{rev.customerFullName}</AppText>
                    <View style={styles.ratingInline}>
                      <Star size={12} color={colors.brandAccent} fill={colors.brandAccent} />
                      <AppText variant="caption" tabular>
                        {rev.rating}.0
                      </AppText>
                    </View>
                  </View>
                  {rev.comment ? <AppText variant="bodyMuted">{rev.comment}</AppText> : null}
                  <AppText variant="caption">
                    {rev.serviceName} · {rev.staffFullName}
                  </AppText>
                </AppCard>
              ))}
              {reviews.length === 0 ? <EmptyState title="Henüz yorum yapılmamış" /> : null}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Fixed Bottom CTA Bar */}
      <SafeAreaView
        edges={['bottom']}
        style={[
          styles.ctaBar,
          { backgroundColor: colors.bgSurface, borderTopColor: colors.border },
        ]}
      >
        <View style={styles.ctaInner}>
          <View>
            <AppText variant="caption">Başlangıç fiyatı</AppText>
            <AppText variant="h3" tabular>
              {minPrice !== null ? formatCurrencyTRY(minPrice) : '—'}
            </AppText>
          </View>

          <AppButton
            testID="branch-book-cta"
            title="Randevu Al"
            variant="primary"
            size="md"
            leftIcon={<CalendarPlus size={18} color={colors.brandPrimaryText} />}
            onPress={() => onStartBooking(branchId, branch.businessName)}
          />
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { paddingBottom: 110 },
  galleryBox: { height: 260, position: 'relative' },
  galleryPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  floatingHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: SPACING.lg, gap: SPACING.lg },
  titleSection: { gap: SPACING.xs + 2 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  directionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.xs,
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
  sectionList: { gap: SPACING.md },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  serviceInfo: { flex: 1, gap: 4 },
  durationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  serviceAction: { alignItems: 'flex-end', gap: SPACING.xs + 2 },
  staffCard: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewCard: { gap: SPACING.xs + 2 },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ratingInline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ctaBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
  },
  ctaInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
});
