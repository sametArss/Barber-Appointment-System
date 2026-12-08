import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, Star, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Skeleton } from '@/components/ui';
import { getApiErrorMessage } from '@/lib/utils';
import {
  mediaService,
  resolveMediaUrl,
  type BusinessMediaItem,
} from '@/services/mediaService';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 10;

interface MediaGalleryManagerProps {
  branchId?: string;
  title?: string;
  description?: string;
  onChanged?: () => void;
}

export const MediaGalleryManager: React.FC<MediaGalleryManagerProps> = ({
  branchId,
  title,
  description,
  onChanged,
}) => {
  const [items, setItems] = useState<BusinessMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mediaService.getMyBusinessMedia(
        branchId ? { branchId } : { sharedOnly: true },
      );
      if (res.success && res.data) {
        setItems(res.data);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Fotoğraflar yüklenemedi.'));
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = MAX_PHOTOS - items.length;
    if (remaining <= 0) {
      toast.warning(`En fazla ${MAX_PHOTOS} fotoğraf yükleyebilirsiniz.`);
      return;
    }

    const toUpload = files.slice(0, remaining);
    setUploading(true);
    let uploadedCount = 0;

    try {
      for (const file of toUpload) {
        if (file.size > MAX_FILE_SIZE_BYTES) {
          toast.error(`${file.name} 5 MB sınırını aşıyor.`);
          continue;
        }
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          toast.error(`${file.name}: Yalnızca JPEG, PNG veya WebP yüklenebilir.`);
          continue;
        }
        const res = await mediaService.uploadPhoto(file, { branchId });
        if (res.success && res.data) {
          uploadedCount++;
        } else {
          toast.error(res.message || `${file.name} yüklenemedi.`);
        }
      }
      if (uploadedCount > 0) {
        toast.success(`${uploadedCount} fotoğraf güvenli WebP formatında yüklendi.`);
        await loadMedia();
        onChanged?.();
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Fotoğraf yükleme sırasında hata oluştu.'));
    } finally {
      setUploading(false);
    }
  };

  const handleSetCover = async (item: BusinessMediaItem) => {
    if (item.isCover) return;
    setBusyId(item.id);
    try {
      const res = await mediaService.setCover(item.id);
      if (res.success) {
        setItems((prev) => prev.map((x) => ({ ...x, isCover: x.id === item.id })));
        toast.success('Kapak fotoğrafı güncellendi.');
        onChanged?.();
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Kapak fotoğrafı güncellenemedi.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: BusinessMediaItem) => {
    setBusyId(item.id);
    try {
      const res = await mediaService.deletePhoto(item.id);
      if (res.success) {
        toast.success('Fotoğraf silindi.');
        await loadMedia();
        onChanged?.();
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Fotoğraf silinemedi.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-lg font-semibold text-slate-900 dark:text-white">
            {title || (branchId ? 'Şube Fotoğraf Galerisi' : 'İşletme Ortak Fotoğraf Galerisi')}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {description ||
              (branchId
                ? 'Bu şubeye özel fotoğraflar. İlk fotoğraf veya seçili kapak, müşteri vitrininde öne çıkar.'
                : 'Tüm şubelerinizde ortak olarak gösterilecek marka fotoğrafları. Şubede kapak yoksa buradaki kapak kullanılır.')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge variant="amber">
            {items.length} / {MAX_PHOTOS} Fotoğraf
          </Badge>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileSelected}
            className="hidden"
          />
          <Button
            type="button"
            size="sm"
            isLoading={uploading}
            disabled={items.length >= MAX_PHOTOS}
            onClick={() => fileInputRef.current?.click()}
            className="gap-1.5 rounded-xl"
          >
            <UploadCloud className="h-4 w-4" />
            Fotoğraf Yükle
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 py-10 text-center transition hover:border-amber-500/50 hover:bg-amber-50/40 dark:border-white/10 dark:bg-slate-950/40 dark:hover:border-amber-400/40"
        >
          <ImagePlus className="h-7 w-7 text-amber-600 dark:text-amber-400" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Henüz fotoğraf eklenmemiş
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            JPEG, PNG veya WebP • Maks. 5 MB • Otomatik EXIF temizliği &amp; WebP optimizasyonu
          </p>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {items.map((item) => {
            const imgUrl = resolveMediaUrl(item.url);
            return (
              <div
                key={item.id}
                className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 dark:border-white/10 dark:bg-slate-950"
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  {imgUrl && (
                    <img
                      src={imgUrl}
                      alt="Salon fotoğrafı"
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  )}
                </div>

                {item.isCover && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                    <Star className="h-3 w-3 fill-current" />
                    Kapak
                  </span>
                )}

                <div className="flex items-center justify-between gap-1 bg-white/95 p-2 dark:bg-slate-900/95">
                  <button
                    type="button"
                    disabled={item.isCover || busyId === item.id}
                    onClick={() => void handleSetCover(item)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-amber-700 transition hover:bg-amber-500/10 disabled:cursor-default disabled:opacity-50 dark:text-amber-300"
                  >
                    <Star className="h-3 w-3" />
                    {item.isCover ? 'Kapak' : 'Kapak Yap'}
                  </button>

                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => void handleDelete(item)}
                    className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-red-600 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                    title="Fotoğrafı Sil"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
