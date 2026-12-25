import React, { useMemo, useRef, useState } from 'react';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import {
  List,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';
import { Platform, Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FONTS, RADIUS, SPACING } from '@/core/theme/tokens';
import type { BranchSummary } from '@/domain/entities/booking';
import {
  AppButton,
  AppInput,
  AppText,
  EmptyState,
} from '@/presentation/design-system';
import { BranchCard } from '@/presentation/features/explore/components/BranchCard';
import {
  useNearbyBranches,
  useUserLocation,
} from '@/presentation/features/explore/hooks/useNearbyBranches';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export interface ExploreScreenProps {
  onOpenBranch: (branch: BranchSummary) => void;
}

const RADIUS_OPTIONS = [5, 10, 25, 50];

export const ExploreScreen: React.FC<ExploreScreenProps> = ({ onOpenBranch }) => {
  const { colors } = useAppTheme();
  const { coords } = useUserLocation();
  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['55%'], []);

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [queryText, setQueryText] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [radiusKm, setRadiusKm] = useState<number | undefined>(undefined);
  const [selectedMapBranch, setSelectedMapBranch] = useState<BranchSummary | null>(null);

  const {
    data: branches = [],
    isLoading,
    isRefetching,
    refetch,
  } = useNearbyBranches({
    latitude: coords.latitude,
    longitude: coords.longitude,
    queryText,
    city,
    district,
    radiusKm,
    pageNumber: 1,
    pageSize: 30,
  });

  const activeFilterCount =
    (city.trim() ? 1 : 0) + (district.trim() ? 1 : 0) + (radiusKm ? 1 : 0);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]} edges={['top']}>
      {/* Top Search & Mode Switch */}
      <View style={styles.topControls}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.bgSurface, borderColor: colors.border },
          ]}
        >
          <Search size={18} color={colors.textSecondary} />
          <TextInput
            value={queryText}
            onChangeText={setQueryText}
            placeholder="Salon, hizmet veya semt ara..."
            placeholderTextColor={colors.textTertiary}
            style={[styles.searchInput, { color: colors.textPrimary }]}
            returnKeyType="search"
          />
          {queryText.length > 0 ? (
            <Pressable onPress={() => setQueryText('')} hitSlop={8}>
              <X size={16} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => sheetRef.current?.expand()}
          style={[
            styles.iconButton,
            {
              backgroundColor: activeFilterCount > 0 ? colors.brandAccentSoft : colors.bgSurface,
              borderColor: activeFilterCount > 0 ? colors.brandAccent : colors.border,
            },
          ]}
          accessibilityLabel="Filtreler"
        >
          <SlidersHorizontal
            size={18}
            color={activeFilterCount > 0 ? colors.brandAccent : colors.textPrimary}
          />
        </Pressable>

        <Pressable
          onPress={() => setViewMode((m) => (m === 'list' ? 'map' : 'list'))}
          style={[
            styles.iconButton,
            { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
          ]}
          accessibilityLabel={viewMode === 'list' ? 'Harita görünümü' : 'Liste görünümü'}
        >
          {viewMode === 'list' ? (
            <MapIcon size={18} color={colors.brandPrimaryText} />
          ) : (
            <List size={18} color={colors.brandPrimaryText} />
          )}
        </Pressable>
      </View>

      {viewMode === 'list' || Platform.OS === 'web' ? (
        <FlashList
          data={branches}
          keyExtractor={(item) => item.branchId}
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
                title="Sonuç bulunamadı"
                description="Arama kelimesini veya filtreleri değiştirip tekrar deneyebilirsin."
                actionLabel="Filtreleri Temizle"
                onAction={() => {
                  setQueryText('');
                  setCity('');
                  setDistrict('');
                  setRadiusKm(undefined);
                }}
              />
            ) : null
          }
        />
      ) : (
        <View style={styles.mapContainer}>
          <MapView
            style={StyleSheet.absoluteFill}
            initialRegion={{
              latitude: branches[0]?.latitude ?? coords.latitude,
              longitude: branches[0]?.longitude ?? coords.longitude,
              latitudeDelta: 0.08,
              longitudeDelta: 0.08,
            }}
          >
            {branches.map((branch) => (
              <Marker
                key={branch.branchId}
                coordinate={{ latitude: branch.latitude, longitude: branch.longitude }}
                pinColor={colors.brandAccent}
                title={branch.businessName}
                description={branch.branchName}
                onPress={() => setSelectedMapBranch(branch)}
              />
            ))}
          </MapView>

          {selectedMapBranch ? (
            <View style={styles.mapPreviewOverlay}>
              <BranchCard branch={selectedMapBranch} onPress={onOpenBranch} />
            </View>
          ) : null}
        </View>
      )}

      {/* Filtre Bottom Sheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: colors.bgSurface }}
        handleIndicatorStyle={{ backgroundColor: colors.borderStrong }}
        backdropComponent={(props) => (
          <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} />
        )}
      >
        <BottomSheetView style={styles.sheetContent}>
          <AppText variant="h3">Aramayı Filtrele</AppText>

          <AppInput
            label="Şehir"
            placeholder="Örn: İstanbul"
            value={city}
            onChangeText={setCity}
          />
          <AppInput
            label="İlçe"
            placeholder="Örn: Kadıköy"
            value={district}
            onChangeText={setDistrict}
          />

          <View style={styles.radiusBlock}>
            <AppText variant="label">Mesafe (km)</AppText>
            <View style={styles.radiusRow}>
              {RADIUS_OPTIONS.map((km) => {
                const selected = radiusKm === km;
                return (
                  <Pressable
                    key={km}
                    onPress={() => setRadiusKm(selected ? undefined : km)}
                    style={[
                      styles.radiusChip,
                      {
                        backgroundColor: selected ? colors.brandPrimary : colors.bgMuted,
                        borderColor: selected ? colors.brandPrimary : colors.border,
                      },
                    ]}
                  >
                    <AppText
                      variant="caption"
                      color={selected ? colors.brandPrimaryText : colors.textPrimary}
                      tabular
                    >
                      {km} km
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.sheetActions}>
            <AppButton
              title="Temizle"
              variant="secondary"
              style={styles.sheetBtn}
              onPress={() => {
                setCity('');
                setDistrict('');
                setRadiusKm(undefined);
              }}
            />
            <AppButton
              title="Uygula"
              variant="primary"
              style={styles.sheetBtn}
              onPress={() => sheetRef.current?.close()}
            />
          </View>
        </BottomSheetView>
      </BottomSheet>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  searchBox: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 15,
  },
  iconButton: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  mapContainer: {
    flex: 1,
  },
  mapPreviewOverlay: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    bottom: SPACING.lg,
  },
  sheetContent: {
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  radiusBlock: {
    gap: SPACING.sm,
  },
  radiusRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  radiusChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  sheetBtn: {
    flex: 1,
  },
});
