import React from 'react';
import { Image } from 'expo-image';
import { MapPin, Scissors, Star } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { resolveMediaUrl } from '@/core/config/env';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import {
  formatDistanceLabel,
  type BranchSummary,
} from '@/domain/entities/booking';
import { AppBadge, AppCard, AppText } from '@/presentation/design-system';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export interface BranchCardProps {
  branch: BranchSummary;
  onPress: (branch: BranchSummary) => void;
  compact?: boolean;
}

export const BranchCard: React.FC<BranchCardProps> = ({
  branch,
  onPress,
  compact = false,
}) => {
  const { colors } = useAppTheme();
  const coverUrl = resolveMediaUrl(branch.coverImageUrl);
  const distanceLabel = formatDistanceLabel(branch.distanceKm, branch.distanceMeters);
  const hasRating = typeof branch.averageRating === 'number' && (branch.totalReviewCount ?? 0) > 0;

  return (
    <Pressable
      onPress={() => onPress(branch)}
      style={({ pressed }) => [
        compact ? styles.compactWrapper : styles.fullWrapper,
        pressed && styles.pressed,
      ]}
      testID={`branch-card-${branch.branchId}`}
    >
      <AppCard padded={false} style={styles.card}>
        <View style={[styles.imageBox, { backgroundColor: colors.bgMuted }]}>
          {coverUrl ? (
            <Image
              source={{ uri: coverUrl }}
              style={styles.image}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View style={styles.placeholder}>
              <Scissors size={28} color={colors.textTertiary} />
            </View>
          )}
          {distanceLabel ? (
            <View style={[styles.distancePill, { backgroundColor: colors.bgSurface }]}>
              <MapPin size={11} color={colors.brandAccent} />
              <AppText variant="caption" tabular style={styles.distanceText}>
                {distanceLabel}
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <View style={styles.titleCol}>
              <AppText variant="h3" numberOfLines={1}>
                {branch.businessName}
              </AppText>
              <AppText variant="caption" numberOfLines={1}>
                {branch.branchName} · {branch.district}, {branch.city}
              </AppText>
            </View>

            {hasRating ? (
              <View style={[styles.ratingBadge, { backgroundColor: colors.brandAccentSoft }]}>
                <Star size={12} color={colors.brandAccent} fill={colors.brandAccent} />
                <AppText variant="caption" color={colors.brandAccent} tabular>
                  {branch.averageRating!.toFixed(1)}
                </AppText>
              </View>
            ) : (
              <AppBadge label="Yeni" variant="accent" />
            )}
          </View>

          {branch.offeredServices.length > 0 ? (
            <View style={styles.tagsRow}>
              {branch.offeredServices.slice(0, 3).map((srv) => (
                <AppBadge key={srv} label={srv} variant="default" />
              ))}
            </View>
          ) : null}
        </View>
      </AppCard>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  fullWrapper: {
    width: '100%',
    marginBottom: SPACING.md,
  },
  compactWrapper: {
    width: 280,
    marginRight: SPACING.md,
  },
  pressed: {
    opacity: 0.92,
  },
  card: {
    overflow: 'hidden',
  },
  imageBox: {
    width: '100%',
    aspectRatio: 16 / 10,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  distancePill: {
    position: 'absolute',
    right: SPACING.sm + 2,
    bottom: SPACING.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  distanceText: {
    fontSize: 11,
  },
  body: {
    padding: SPACING.md + 2,
    gap: SPACING.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  titleCol: {
    flex: 1,
    gap: 2,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
});
