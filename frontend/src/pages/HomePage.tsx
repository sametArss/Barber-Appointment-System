import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  ChevronDown,
  MapPin,
  Search,
  Star,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BranchMap } from '@/components/explore/BranchMap';
import { MakasLogo } from '@/components/common/MakasLogo';
import { Button, Card, CardContent, Skeleton } from '@/components/ui';
import { cn, formatDistance, getApiErrorMessage } from '@/lib/utils';
import { resolveMediaUrl } from '@/services/mediaService';
import { searchService } from '@/services/searchService';
import type { BranchSearchResponse } from '@/types/booking';

const DEFAULT_COORDS = { lat: 40.991, lng: 29.022 };

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [coords, setCoords] = useState(DEFAULT_COORDS);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [radiusKm, setRadiusKm] = useState<number | ''>('');
  const [branches, setBranches] = useState<BranchSearchResponse[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const areaSearch = Boolean(city.trim() || district.trim());

  const search = useCallback(
    async (
      targetCoords = coords,
      filters: { queryText: string; city: string; district: string; radiusKm: number | '' } = {
        queryText: query,
        city,
        district,
        radiusKm,
      },
    ) => {
      setLoading(true);
      try {
        const response = await searchService.getNearbyBranches({
          latitude: targetCoords.lat,
          longitude: targetCoords.lng,
          radiusKm: filters.radiusKm === '' ? undefined : filters.radiusKm,
          queryText: filters.queryText,
          city: filters.city,
          district: filters.district,
          pageNumber: 1,
          pageSize: 12,
        });
        if (response.success && response.data) {
          setBranches(response.data);
          setSelected(response.data[0]?.branchId ?? null);
        } else {
          toast.error(response.message || 'Salonlar yüklenemedi.');
        }
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'Salonlar alınamadı.'));
      } finally {
        setLoading(false);
      }
    },
    [city, coords, district, query, radiusKm],
  );

  useEffect(() => {
    if (!navigator.geolocation) {
      search(DEFAULT_COORDS, { queryText: '', city: '', district: '', radiusKm: '' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords: position }) => {
        const next = { lat: position.latitude, lng: position.longitude };
        setCoords(next);
        search(next, { queryText: '', city: '', district: '', radiusKm: '' });
      },
      () => {
        search(DEFAULT_COORDS, { queryText: '', city: '', district: '', radiusKm: '' });
      },
      { timeout: 5000 },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    search(coords, { queryText: query, city, district, radiusKm });
  };

  return (
    <div className="space-y-10 pb-10">
      {/* MakasStudio Minimal Editorial Hero */}
      <section className="space-y-6 pt-2 sm:pt-4">
        <div className="max-w-3xl space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C87D55]">
            Berber, Kuaför ve Bakım Stüdyoları
          </p>
          <h1 className="font-display text-3xl font-bold leading-[1.12] tracking-[-0.02em] text-[#18181B] dark:text-[#FAF9F6] sm:text-5xl">
            Tarzına en uygun stüdyoyu keşfet,
            <br className="hidden sm:inline" /> saniyeler içinde randevunu al.
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#71717A] dark:text-zinc-400 sm:text-base">
            Onaylı berber ve unisex kuaför stüdyolarını karşılaştır, canlı müsait saatleri gör ve beklemeden yerini ayırt.
          </p>
        </div>

        {/* Structured MakasStudio Search Bar (12px radius, 1px #E4E4E7) */}
        <form
          onSubmit={handleSubmit}
          className="rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-3 transition-shadow duration-150 hover:shadow-[0_4px_12px_rgba(24,24,27,0.06)] dark:border-zinc-800 dark:bg-[#141417] sm:p-4"
        >
          <div className="grid gap-3 md:grid-cols-12 md:items-end">
            {/* Search Input */}
            <div className="md:col-span-4">
              <label
                htmlFor="home-search-query"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#71717A]"
              >
                Hizmet veya Salon
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                <input
                  id="home-search-query"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Saç kesimi, balayage veya salon adı..."
                  className="h-10 w-full rounded-[8px] border border-[#E4E4E7] bg-[#FAF9F6] pl-9 pr-3 text-sm text-[#18181B] placeholder:text-[#71717A] transition focus:border-[#C87D55] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#C87D55]/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* City Input */}
            <div className="md:col-span-2">
              <label
                htmlFor="home-city-input"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#71717A]"
              >
                Şehir
              </label>
              <input
                id="home-city-input"
                type="text"
                placeholder="İstanbul"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-10 w-full rounded-[8px] border border-[#E4E4E7] bg-[#FAF9F6] px-3 text-sm text-[#18181B] placeholder:text-[#71717A] transition focus:border-[#C87D55] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#C87D55]/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>

            {/* District Input */}
            <div className="md:col-span-2">
              <label
                htmlFor="home-district-input"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#71717A]"
              >
                Semt / İlçe
              </label>
              <input
                id="home-district-input"
                type="text"
                placeholder="Kadıköy"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="h-10 w-full rounded-[8px] border border-[#E4E4E7] bg-[#FAF9F6] px-3 text-sm text-[#18181B] placeholder:text-[#71717A] transition focus:border-[#C87D55] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#C87D55]/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>

            {/* Distance Selector */}
            <div className="md:col-span-2">
              <label
                htmlFor="home-radius-select"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#71717A]"
              >
                {areaSearch ? 'Bölge Araması' : 'Mesafe'}
              </label>
              <div className="relative">
                <select
                  id="home-radius-select"
                  value={radiusKm}
                  disabled={areaSearch}
                  onChange={(e) => {
                    const next = e.target.value === '' ? '' : Number(e.target.value);
                    setRadiusKm(next);
                    search(coords, { queryText: query, city, district, radiusKm: next });
                  }}
                  className="h-10 w-full appearance-none rounded-[8px] border border-[#E4E4E7] bg-[#FAF9F6] pl-3 pr-8 text-sm text-[#18181B] transition focus:border-[#C87D55] focus:bg-[#FFFFFF] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value="">Tümü</option>
                  <option value={2}>2 km</option>
                  <option value={5}>5 km</option>
                  <option value={10}>10 km</option>
                  <option value={15}>15 km</option>
                  <option value={25}>25 km</option>
                  <option value={50}>50 km</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
              </div>
            </div>

            {/* Terracotta Primary Search Button */}
            <div className="md:col-span-2">
              <Button
                type="submit"
                variant="accent"
                isLoading={loading}
                className="h-10 w-full gap-2 rounded-[8px] font-semibold"
              >
                <Search className="h-4 w-4" />
                Salon Ara
              </Button>
            </div>
          </div>
        </form>

        {/* Quick Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {['Tümü', 'Saç Kesimi', 'Sakal & Bakım', 'Boya & Balayage', 'Fön & Şekillendirme', 'Cilt Bakımı'].map(
            (cat) => {
              const isAll = cat === 'Tümü';
              const active = isAll ? !query.trim() : query.trim().toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    const nextQ = isAll ? '' : cat;
                    setQuery(nextQ);
                    search(coords, { queryText: nextQ, city, district, radiusKm });
                  }}
                  className={cn(
                    'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150',
                    active
                      ? 'border-[#18181B] bg-[#18181B] text-[#FFFFFF] dark:border-[#FAF9F6] dark:bg-[#FAF9F6] dark:text-[#18181B]'
                      : 'border-[#E4E4E7] bg-[#FFFFFF] text-[#18181B] hover:border-[#18181B]/40 dark:border-zinc-800 dark:bg-[#141417] dark:text-zinc-200',
                  )}
                >
                  {cat}
                </button>
              );
            },
          )}
        </div>
      </section>

      {/* Main Content Grid: 35% Scrollable Cards / 65% Contained Interactive Map */}
      <section className="space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C87D55]">
              Yakınındaki Seçkin Stüdyolar
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em] text-[#18181B] dark:text-[#FAF9F6]">
              Sana en yakın stüdyoyu seç
            </h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/explore')}
          >
            Tüm stüdyoları keşfet
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[38fr_62fr] lg:items-start">
          {/* Left Column: Crisp 1px-bordered Editorial Salon Cards */}
          <div className="space-y-3 lg:h-[calc(100vh-200px)] lg:min-h-[540px] lg:overflow-y-auto lg:pr-2">
            {loading && branches.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <Card key={idx} className="overflow-hidden">
                  <Skeleton className="aspect-[16/10] w-full rounded-none" />
                  <CardContent className="space-y-3 p-4">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-9 w-full" />
                  </CardContent>
                </Card>
              ))
            ) : branches.length > 0 ? (
              branches.map((branch) => {
                const isSelected = selected === branch.branchId;
                const coverUrl = resolveMediaUrl(branch.coverImageUrl);
                return (
                  <Card
                    key={branch.branchId}
                    onClick={() => setSelected(branch.branchId)}
                    className={cn(
                      'group relative cursor-pointer overflow-hidden hover:shadow-[0_4px_12px_rgba(24,24,27,0.06)]',
                      isSelected && 'border-[#18181B] ring-1 ring-[#18181B]/10 dark:border-[#C87D55]',
                    )}
                  >
                    {/* 16:10 Salon Kapak Fotoğrafı */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#E4E4E7] bg-[#FAF9F6] dark:border-zinc-800 dark:bg-zinc-900">
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={branch.branchName}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#71717A] dark:text-zinc-500">
                          <MakasLogo size="sm" showWordmark={false} />
                          <span className="text-[11px] font-medium tracking-wide">
                            Stüdyo fotoğrafı yakında
                          </span>
                        </div>
                      )}

                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-[#E4E4E7]/90 bg-[#FFFFFF]/95 px-2.5 py-0.5 text-xs font-semibold text-[#C87D55] tabular-nums backdrop-blur-sm dark:border-zinc-700 dark:bg-[#141417]/90">
                        <Star className="h-3 w-3 fill-[#C87D55] text-[#C87D55]" />
                        {branch.totalReviewCount && branch.totalReviewCount > 0 && branch.averageRating
                          ? `${branch.averageRating.toFixed(1)} (${branch.totalReviewCount})`
                          : 'Yeni'}
                      </span>
                    </div>

                    <CardContent className="p-4">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium text-[#71717A] dark:text-zinc-400">
                          {branch.businessName}
                        </p>
                        <h3 className="mt-0.5 truncate font-display text-base font-semibold text-[#18181B] dark:text-[#FAF9F6]">
                          {branch.branchName}
                        </h3>
                        <p className="mt-1 flex items-center gap-1 truncate text-xs text-[#71717A] dark:text-zinc-400 tabular-nums">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C87D55]" />
                          <span className="truncate">
                            {areaSearch
                              ? `${branch.district}, ${branch.city}`
                              : `${formatDistance(branch.distanceMeters)} · ${branch.district}`}
                          </span>
                        </p>
                      </div>

                      {branch.offeredServices.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {branch.offeredServices.slice(0, 3).map((service) => (
                            <span
                              key={service}
                              className="rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-[#18181B] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                            >
                              {service}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#E4E4E7] pt-3 dark:border-zinc-800">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/branch/${branch.branchId}`, { state: { branch } });
                          }}
                          className="cursor-pointer text-xs font-medium text-[#71717A] transition-colors hover:text-[#18181B] dark:text-zinc-400 dark:hover:text-zinc-100"
                        >
                          Stüdyoyu İncele →
                        </button>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/book/${branch.branchId}`, { state: { branch } });
                          }}
                        >
                          <CalendarPlus className="h-3.5 w-3.5" />
                          Randevu Al
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            ) : (
              <Card className="flex min-h-[240px] items-center justify-center">
                <CardContent className="p-8 text-center">
                  <p className="font-display text-lg font-semibold text-[#18181B] dark:text-[#FAF9F6]">
                    Bu kriterlere uygun salon bulunamadı
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#71717A] dark:text-zinc-400">
                    Filtreleri temizleyerek veya farklı bir semt seçerek tekrar deneyebilirsin.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column (65%): Contained Rounded Interactive Map */}
          <div className="min-w-0">
            <BranchMap
              userLocation={coords}
              radiusKm={radiusKm === '' ? null : radiusKm}
              areaSearch={areaSearch}
              branches={branches}
              selectedBranchId={selected}
              onSelectBranch={setSelected}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
