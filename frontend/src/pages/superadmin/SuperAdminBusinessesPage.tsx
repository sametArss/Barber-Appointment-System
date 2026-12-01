import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ChevronRight, Power, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, Skeleton } from '@/components/ui';
import { formatCurrency, getApiErrorMessage } from '@/lib/utils';
import { superAdminService } from '@/services/superAdminService';
import type { SuperAdminBusinessItem } from '@/types/superAdmin';

const PAGE_SIZE = 20;

export const SuperAdminBusinessesPage: React.FC = () => {
  const [items, setItems] = useState<SuperAdminBusinessItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadBusinesses = useCallback(
    async (skip = 0, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const isActive =
          statusFilter === 'all' ? undefined : statusFilter === 'active';
        const res = await superAdminService.getBusinesses({
          search: search.trim() || undefined,
          isActive,
          skip,
          take: PAGE_SIZE,
        });
        if (res.success && res.data) {
          const incoming = res.data;
          setHasMore(incoming.length === PAGE_SIZE);
          setItems((prev) => (append ? [...prev, ...incoming] : incoming));
        }
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'İşletmeler yüklenemedi.'));
      } finally {
        if (append) setLoadingMore(false);
        else setLoading(false);
      }
    },
    [search, statusFilter],
  );

  useEffect(() => {
    void loadBusinesses(0, false);
  }, [loadBusinesses]);

  const handleToggle = async (biz: SuperAdminBusinessItem) => {
    setTogglingId(biz.id);
    try {
      const res = await superAdminService.toggleBusinessStatus(biz.id);
      if (res.success) {
        setItems((prev) =>
          prev.map((x) => (x.id === biz.id ? { ...x, isActive: !x.isActive } : x)),
        );
        toast.success(res.message || 'İşletme durumu güncellendi.');
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'İşlem başarısız.'));
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-[#FAF8F5]">
          İşletme Yönetimi
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Platformdaki tüm berber ve kuaför işletmelerini inceleyin, askıya alın veya aktifleştirin.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="İşletme adı, e-posta veya telefon ara..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm dark:border-white/10 dark:bg-slate-900/70"
          />
        </div>

        <div className="flex gap-1.5">
          {(['all', 'active', 'inactive'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'border-[#D97706] bg-[#D97706] text-white dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                  : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-300'
              }`}
            >
              {st === 'all' ? 'Tümü' : st === 'active' ? 'Aktif' : 'Askıda'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="rounded-2xl">
          <CardContent className="py-12 text-center text-sm text-slate-500">
            Arama kriterlerine uygun işletme bulunamadı.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((biz) => (
            <Card
              key={biz.id}
              className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65"
            >
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-400">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/superadmin/businesses/${biz.id}`}
                        className="font-serif text-base font-semibold text-slate-900 transition hover:text-[#D97706] dark:text-white dark:hover:text-amber-400"
                      >
                        {biz.name}
                      </Link>
                      <Badge variant={biz.isActive ? 'success' : 'danger'}>
                        {biz.isActive ? 'Aktif' : 'Askıda'}
                      </Badge>
                      <Badge variant="amber">{biz.activePlanName || 'Paket Yok'}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {biz.email} • {biz.phoneNumber}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      <strong>{biz.branchCount}</strong> şube • <strong>{biz.staffCount}</strong>{' '}
                      personel • <strong>{biz.totalAppointments}</strong> randevu • Toplam Ciro:{' '}
                      <strong>{formatCurrency(biz.totalRevenue)}</strong>{' '}
                      <span className="text-emerald-700 dark:text-emerald-400">
                        (Bu ay: <strong>{formatCurrency(biz.currentMonthRevenue)}</strong>)
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/superadmin/businesses/${biz.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-300"
                  >
                    Detay & Şubeler
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>

                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={togglingId === biz.id}
                    onClick={() => void handleToggle(biz)}
                    className={
                      biz.isActive
                        ? 'gap-1.5 rounded-xl border-red-200 text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300'
                        : 'gap-1.5 rounded-xl border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-300'
                    }
                  >
                    <Power className="h-3.5 w-3.5" />
                    {biz.isActive ? 'Askıya Al' : 'Aktifleştir'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="sm"
                isLoading={loadingMore}
                onClick={() => void loadBusinesses(items.length, true)}
                className="rounded-xl"
              >
                Daha Fazla İşletme Yükle
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
