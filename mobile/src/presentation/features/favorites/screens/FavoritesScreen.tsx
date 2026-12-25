import React from 'react';
import { FlashList } from '@shopify/flash-list';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, MapPin, Star } from 'lucide-react-native';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import { customerRepository } from '@/data/repositories/customer.repository';
import type { ICustomerRepository } from '@/domain/repositories/ICustomerRepository';
import { AppButton, AppCard, AppText, EmptyState } from '@/presentation/design-system';
import { QUERY_KEYS } from '@/presentation/features/explore/hooks/useNearbyBranches';
import { useAppTheme } from '@/presentation/store/useThemeStore';
import type { FavoriteBranchDto } from '@/types';

export interface FavoritesScreenProps {
  onOpenBranch: (branchId: string) => void;
  onOpenExplore: () => void;
  repository?: ICustomerRepository;
}

export const FavoritesScreen: React.FC<FavoritesScreenProps> = ({
  onOpenBranch,
  onOpenExplore,
  repository = customerRepository,
}) => {
  const { colors } = useAppTheme();
  const queryClient = useQueryClient();

  const {
    data: favorites = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['my-favorites'],
    queryFn: () => repository.getMyFavorites(),
  });

  const removeMutation = useMutation({
    mutationFn: (branchId: string) => repository.removeFavorite(branchId),
    onMutate: async (branchId) => {
      await queryClient.cancelQueries({ queryKey: ['my-favorites'] });
      const prev = queryClient.getQueryData<FavoriteBranchDto[]>(['my-favorites']);
      queryClient.setQueryData<FavoriteBranchDto[]>(
        ['my-favorites'],
        (old = []) => old.filter((f) => f.branchId !== branchId),
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(['my-favorites'], ctx.prev);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-favorites'] });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myFavoriteIds() });
    },
  });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]} edges={['top']}>
      <View style={styles.header}>
        <AppText variant="eyebrow">Kayıtlı Stüdyolar</AppText>
        <AppText variant="display">Favorilerim</AppText>
      </View>

      <FlashList
        data={favorites}
        keyExtractor={(item) => item.branchId}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.brandAccent}
          />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => onOpenBranch(item.branchId)}>
            <AppCard style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.flex}>
                  <AppText variant="h3">{item.businessName}</AppText>
                  <AppText variant="bodyMuted">{item.branchName}</AppText>
                </View>

                <Pressable
                  testID={`remove-fav-${item.branchId}`}
                  onPress={() => removeMutation.mutate(item.branchId)}
                  style={[styles.heartBtn, { backgroundColor: colors.dangerBg }]}
                  accessibilityLabel="Favorilerden çıkar"
                >
                  <Heart size={18} color={colors.danger} fill={colors.danger} />
                </Pressable>
              </View>

              <View style={styles.metaRow}>
                <MapPin size={14} color={colors.textSecondary} />
                <AppText variant="caption" style={styles.flex} numberOfLines={1}>
                  {item.district}, {item.city} · {item.address}
                </AppText>
              </View>

              <View style={styles.bottomRow}>
                <View style={[styles.ratingPill, { backgroundColor: colors.brandAccentSoft }]}>
                  <Star size={12} color={colors.brandAccent} fill={colors.brandAccent} />
                  <AppText variant="caption" color={colors.brandAccent} tabular>
                    {item.totalReviewCount > 0 ? item.averageRating.toFixed(1) : 'Yeni'}
                  </AppText>
                </View>

                <AppButton
                  title="Stüdyoya Git"
                  variant="secondary"
                  size="sm"
                  onPress={() => onOpenBranch(item.branchId)}
                />
              </View>
            </AppCard>
          </Pressable>
        )}
        ListEmptyComponent={
          !isLoading ? (
            <EmptyState
              icon={<Heart size={26} color={colors.brandAccent} />}
              title="Henüz favori stüdyon yok"
              description="Beğendiğin salonları kalp ikonuna dokunarak buraya kaydedebilirsin."
              actionLabel="Stüdyoları Keşfet"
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
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    gap: 4,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  heartBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
});
