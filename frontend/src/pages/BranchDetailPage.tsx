import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  BranchGallerySection,
  BranchHeroSection,
  BranchReviewsSection,
  BranchServicesSection,
  BranchStaffSection,
} from '@/components/branch';
import { Button } from '@/components/ui';
import { formatCurrency, getApiErrorMessage } from '@/lib/utils';
import { bookingService } from '@/services/bookingService';
import { favoriteService } from '@/services/favoriteService';
import { mediaService, type BusinessMediaItem } from '@/services/mediaService';
import { reviewService } from '@/services/reviewService';
import { searchService } from '@/services/searchService';
import { useAuthStore } from '@/store/useAuthStore';
import {
  AppointmentStatus,
  type AppointmentResponse,
  type BranchSearchResponse,
  type BranchServiceResponse,
  type StaffResponse,
} from '@/types/booking';
import type { ReviewResponse } from '@/types/review';

interface BranchDetailLocationState {
  branch?: BranchSearchResponse;
}

export const BranchDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = location.state as BranchDetailLocationState | null;

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const currentUser = useAuthStore((s) => s.user);
  const hasRole = useAuthStore((s) => s.hasRole);
  const isOwnerOrManager = hasRole(['BusinessOwner', 'BusinessManager']);

  const [branch, setBranch] = useState<BranchSearchResponse | undefined>(routeState?.branch);
  const [services, setServices] = useState<BranchServiceResponse[]>([]);
  const [staff, setStaff] = useState<StaffResponse[]>([]);
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [gallery, setGallery] = useState<BusinessMediaItem[]>([]);
  const [myAppointments, setMyAppointments] = useState<AppointmentResponse[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set());
  const [togglingFavorite, setTogglingFavorite] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadBranchDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [branchRes, srvRes, staffRes, revRes, galleryRes, myApptRes, favRes] = await Promise.all([
        searchService.getBranch(id),
        bookingService.getBranchServices(id),
        bookingService.getBranchStaff(id),
        reviewService.getBranchReviews(id),
        mediaService.getPublicBranchGallery(id).catch(() => null),
        isAuthenticated ? bookingService.getMyAppointments().catch(() => null) : Promise.resolve(null),
        isAuthenticated ? favoriteService.getMyFavoriteBranchIds().catch(() => null) : Promise.resolve(null),
      ]);

      if (branchRes.data) {
        setBranch((prev) => ({
          ...branchRes.data!,
          distanceMeters: prev?.distanceMeters ?? branchRes.data!.distanceMeters,
          distanceKm: prev?.distanceKm ?? branchRes.data!.distanceKm,
        }));
      }
      setServices((srvRes.data ?? []).filter((s) => s.isActive));
      setStaff((staffRes.data ?? []).filter((s) => s.isBookable));
      setReviews(revRes.data ?? []);
      if (galleryRes?.success && galleryRes.data) {
        setGallery(galleryRes.data);
      }
      if (myApptRes?.success && myApptRes.data) {
        setMyAppointments(myApptRes.data);
      }
      if (favRes?.success && favRes.data) {
        setFavoriteIds(new Set(favRes.data));
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Şube detayları alınamadı.'));
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    void loadBranchDetails();
  }, [loadBranchDetails]);

  const minPrice = useMemo(() => {
    if (services.length === 0) return null;
    return Math.min(...services.map((s) => s.finalPrice));
  }, [services]);

  const averageRating = useMemo(() => {
    if (reviews.length > 0) {
      return reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    }
    if (branch?.totalReviewCount && branch.totalReviewCount > 0 && branch.averageRating) {
      return branch.averageRating;
    }
    return null;
  }, [reviews, branch?.averageRating, branch?.totalReviewCount]);

  const reviewCount = reviews.length > 0 ? reviews.length : (branch?.totalReviewCount ?? 0);

  const eligibleAppointments = useMemo(() => {
    if (!id || !isAuthenticated) return [];
    if (isOwnerOrManager && currentUser?.businessId && branch?.businessId === currentUser.businessId) {
      return [];
    }
    const reviewedAppointmentIds = new Set(reviews.map((r) => r.appointmentId));
    return myAppointments.filter(
      (a) =>
        a.branchId === id &&
        a.status === AppointmentStatus.Completed &&
        !reviewedAppointmentIds.has(a.id),
    );
  }, [id, isAuthenticated, isOwnerOrManager, currentUser?.businessId, branch?.businessId, myAppointments, reviews]);

  if (!id) return null;

  const handleShare = () => {
    if (navigator.share) {
      void navigator.share({
        title: branch?.branchName || 'MakasStudio Salonu',
        url: window.location.href,
      });
    } else {
      void navigator.clipboard.writeText(window.location.href);
      toast.success('Salon bağlantısı kopyalandı!');
    }
  };

  const isFavorited = Boolean(id && favoriteIds.has(id));

  const handleToggleFavorite = async () => {
    if (!id) return;
    if (!isAuthenticated) {
      toast.info('Şubeleri favorilemek için giriş yapmalısınız.');
      navigate('/login');
      return;
    }
    setTogglingFavorite(true);
    try {
      const res = await favoriteService.toggleFavorite(id);
      if (res.success && res.data) {
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          if (res.data!.isFavorited) {
            next.add(id);
          } else {
            next.delete(id);
          }
          return next;
        });
        toast.success(res.message || (res.data.isFavorited ? 'Şube favorilere eklendi.' : 'Şube favorilerden çıkarıldı.'));
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Favori durumu güncellenemedi.'));
    } finally {
      setTogglingFavorite(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-24 lg:pb-16">
      <BranchHeroSection
        branch={branch}
        loading={loading}
        serviceCount={services.length}
        staffCount={staff.length}
        minPrice={minPrice}
        averageRating={averageRating}
        reviewCount={reviewCount}
        isFavorited={isFavorited}
        togglingFavorite={togglingFavorite}
        onToggleFavorite={handleToggleFavorite}
        onBack={() => navigate(-1)}
        onShare={handleShare}
        onBook={() => navigate(`/book/${id}`, { state: { branch } })}
      />

      {/* Salon Photo Gallery (Branch + Shared Business Photos) */}
      <BranchGallerySection photos={gallery} salonName={branch?.branchName} />

      {/* Services & Staff Grid */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <BranchServicesSection
            services={services}
            staff={staff}
            loading={loading}
            onSelectService={(serviceId) =>
              navigate(`/book/${id}`, {
                state: { branch, preselectedServiceId: serviceId },
              })
            }
          />
        </div>

        <div className="lg:col-span-5">
          <BranchStaffSection staff={staff} reviews={reviews} loading={loading} />
        </div>
      </div>

      {/* Real DB Reviews & Rating Breakdown */}
      <BranchReviewsSection
        reviews={reviews}
        loading={loading}
        eligibleAppointments={eligibleAppointments}
        onReviewCreated={loadBranchDetails}
      />

      {/* Mobil Sticky Randevu Çubuğu */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E4E4E7] bg-[#FFFFFF]/95 px-4 py-3 backdrop-blur-md dark:border-zinc-800 dark:bg-[#141417]/95 lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-[#18181B] dark:text-[#FAF9F6]">
              {branch?.branchName || 'Stüdyo'}
            </p>
            <p className="text-xs text-[#71717A] tabular-nums dark:text-zinc-400">
              {minPrice !== null ? `${formatCurrency(minPrice)}'den başlayan fiyatlar` : `${services.length} hizmet`}
            </p>
          </div>
          <Button
            variant="accent"
            size="md"
            className="shrink-0 gap-1.5"
            onClick={() => navigate(`/book/${id}`, { state: { branch } })}
          >
            <CalendarPlus className="h-4 w-4" />
            Randevu Al
          </Button>
        </div>
      </div>
    </div>
  );
};
