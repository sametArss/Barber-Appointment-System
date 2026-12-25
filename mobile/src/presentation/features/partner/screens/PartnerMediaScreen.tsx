import React, { useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ImagePlus, Star, Trash2 } from 'lucide-react-native';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { resolveMediaUrl } from '@/core/config/env';
import { AppError } from '@/core/error/AppError';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import { partnerRepository } from '@/data/repositories/partner.repository';
import type { IPartnerRepository } from '@/domain/repositories/IPartnerRepository';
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

export interface PartnerMediaScreenProps {
  repository?: IPartnerRepository;
}

export const PartnerMediaScreen: React.FC<PartnerMediaScreenProps> = ({
  repository = partnerRepository,
}) => {
  const { colors } = useAppTheme();
  const queryClient = useQueryClient();
  const roles = useAuthStore((s) => s.user?.roles ?? []);
  const isManager = hasAnyRole(roles, ['BusinessOwner', 'BusinessManager']);

  const [uploadError, setUploadError] = useState<string | null>(null);

  const { data: branches = [] } = useQuery({
    queryKey: ['partner-branches'],
    queryFn: () => repository.getMyBranches(),
    enabled: isManager,
  });

  const activeBranchId = branches[0]?.id;

  const {
    data: photos = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['partner-media', activeBranchId],
    queryFn: () => repository.getBusinessMedia(activeBranchId),
    enabled: isManager,
  });

  const uploadMutation = useMutation({
    mutationFn: (asset: ImagePicker.ImagePickerAsset) =>
      repository.uploadBranchPhoto({
        uri: asset.uri,
        name: asset.fileName ?? `salon-${Date.now()}.jpg`,
        type: asset.mimeType ?? 'image/jpeg',
        branchId: activeBranchId,
        isCover: photos.length === 0,
      }),
    onSuccess: () => {
      setUploadError(null);
      void queryClient.invalidateQueries({ queryKey: ['partner-media'] });
    },
    onError: (err) => {
      const appErr = err instanceof AppError ? err : null;
      setUploadError(appErr?.message ?? 'Fotoğraf yüklenemedi.');
    },
  });

  const setCoverMutation = useMutation({
    mutationFn: (mediaId: string) => repository.setCoverPhoto(mediaId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['partner-media'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (mediaId: string) => repository.deletePhoto(mediaId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['partner-media'] }),
  });

  const handlePickPhoto = async () => {
    setUploadError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setUploadError('Fotoğraf yüklemek için galeri izni gereklidir.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      uploadMutation.mutate(result.assets[0]);
    }
  };

  if (!isManager) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
        <EmptyState
          icon={<Camera size={26} color={colors.brandAccent} />}
          title="İşletme Yöneticisi Yetkisi Gerekli"
          description="Salon galerisini yalnızca işletme sahipleri ve yöneticileri düzenleyebilir."
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="eyebrow">Stüdyo Medya</AppText>
          <AppText variant="display">Galeri</AppText>
        </View>
        <AppButton
          testID="upload-photo-btn"
          title="Fotoğraf Ekle"
          variant="primary"
          size="sm"
          loading={uploadMutation.isPending}
          leftIcon={<ImagePlus size={16} color={colors.brandPrimaryText} />}
          onPress={handlePickPhoto}
        />
      </View>

      {uploadError ? (
        <View style={styles.errorWrap}>
          <AppBadge label={uploadError} variant="danger" />
        </View>
      ) : null}

      <FlashList
        data={photos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.brandAccent}
          />
        }
        renderItem={({ item }) => {
          const uri = resolveMediaUrl(item.url);
          return (
            <AppCard padded={false} style={styles.photoCard}>
              {uri ? (
                <Image source={{ uri }} style={styles.photo} contentFit="cover" />
              ) : null}
              <View style={styles.photoFooter}>
                {item.isCover ? (
                  <AppBadge label="Kapak Fotoğrafı" variant="accent" />
                ) : (
                  <Pressable
                    onPress={() => setCoverMutation.mutate(item.id)}
                    style={styles.inlineAction}
                  >
                    <Star size={14} color={colors.brandAccent} />
                    <AppText variant="caption" color={colors.brandAccent}>
                      Kapak Yap
                    </AppText>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => deleteMutation.mutate(item.id)}
                  style={styles.inlineAction}
                  accessibilityLabel="Fotoğrafı sil"
                >
                  <Trash2 size={15} color={colors.danger} />
                  <AppText variant="caption" color={colors.danger}>
                    Sil
                  </AppText>
                </Pressable>
              </View>
            </AppCard>
          );
        }}
        ListEmptyComponent={
          !isLoading ? (
            <EmptyState
              icon={<ImagePlus size={26} color={colors.brandAccent} />}
              title="Henüz fotoğraf eklenmemiş"
              description="Stüdyonun 16:10 kapak fotoğrafını hemen telefonundan yükleyebilirsin."
              actionLabel="Galeriden Seç"
              onAction={handlePickPhoto}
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
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  errorWrap: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  photoCard: {
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  photo: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
  },
  photoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
  },
  inlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
});
