import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  CreditCard,
  RefreshCw,
  Star,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { MonthlyRevenueChart } from '@/components/superadmin/MonthlyRevenueChart';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui';
import { formatCurrency, getApiErrorMessage } from '@/lib/utils';
import { superAdminService } from '@/services/superAdminService';
import type { PlatformOverview } from '@/types/superAdmin';

export const SuperAdminDashboardPage: React.FC = () => {
  const [overview, setOverview] = useState<PlatformOverview | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async (year: number) => {
    setLoading(true);
    try {
      const res = await superAdminService.getOverview(year);
      if (res.success && res.data) {
        setOverview(res.data);
      } else {
        toast.error(res.message || 'Platform özeti alınamadı.');
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Platform özeti yüklenemedi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(selectedYear);
  }, [loadOverview, selectedYear]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D97706] dark:text-amber-400">
            SaaS Platform Kontrol Merkezi
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-[#FAF8F5]">
            Platform Genel Bakış
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tüm işletmeler, şubeler, kullanıcılar ve gelir metriklerini tek ekrandan izleyin.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadOverview(selectedYear)}
          isLoading={loading}
          className="h-10 gap-2 rounded-xl"
        >
          <RefreshCw className="h-4 w-4" />
          Yenile
        </Button>
      </div>

      {loading || !overview ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Toplam İşletme
                  </span>
                  <Building2 className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-slate-900 dark:text-white">
                  {overview.totalBusinesses}
                </p>
                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                  {overview.activeBusinesses} aktif işletme
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Toplam Şube
                  </span>
                  <Store className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-slate-900 dark:text-white">
                  {overview.totalBranches}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {overview.activeBranches} aktif şube
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Toplam Kullanıcı
                  </span>
                  <Users className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-slate-900 dark:text-white">
                  {overview.totalUsers}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {overview.activeUsers} aktif hesap
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Platform Cirosu
                  </span>
                  <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-slate-900 dark:text-white">
                  {formatCurrency(overview.totalPlatformRevenue)}
                </p>
                <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                  Bu ay: <strong>{formatCurrency(overview.currentMonthRevenue)}</strong> •{' '}
                  {overview.completedAppointments} tamamlanan
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Toplam Randevu
                  </span>
                  <CalendarCheck2 className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-slate-900 dark:text-white">
                  {overview.totalAppointments}
                </p>
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                  {overview.pendingAppointments} onay bekliyor
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Abonelik &amp; Puan
                  </span>
                  <CreditCard className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-slate-900 dark:text-white">
                  {overview.activeSubscriptions}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  {overview.totalReviews > 0
                    ? `${overview.averagePlatformRating.toFixed(1)} (${overview.totalReviews} yorum)`
                    : 'Henüz yorum yok'}
                </p>
              </CardContent>
            </Card>
          </div>

          <MonthlyRevenueChart
            title="Platform 12 Aylık Ciro Dağılımı"
            selectedYear={overview.selectedYear}
            selectedYearRevenue={overview.selectedYearRevenue}
            currentMonthRevenue={overview.currentMonthRevenue}
            previousMonthRevenue={overview.previousMonthRevenue}
            changePercent={overview.monthlyRevenueChangePercent}
            points={overview.monthlyRevenue}
            onYearChange={(yr) => setSelectedYear(yr)}
            loading={loading}
          />

          <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-serif text-lg">Son Katılan İşletmeler</CardTitle>
              <Link
                to="/superadmin/businesses"
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
              >
                Tümünü Yönet
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 dark:divide-white/10">
              {overview.recentBusinesses.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">Henüz işletme kaydı yok.</p>
              ) : (
                overview.recentBusinesses.map((biz) => (
                  <div
                    key={biz.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/superadmin/businesses/${biz.id}`}
                          className="truncate font-semibold text-slate-900 transition hover:text-[#D97706] dark:text-white dark:hover:text-amber-400"
                        >
                          {biz.name}
                        </Link>
                        <Badge variant={biz.isActive ? 'success' : 'danger'}>
                          {biz.isActive ? 'Aktif' : 'Askıda'}
                        </Badge>
                        {biz.activePlanName && <Badge variant="amber">{biz.activePlanName}</Badge>}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {biz.email} • {biz.branchCount} şube • {biz.staffCount} personel
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {formatCurrency(biz.totalRevenue)}
                      </p>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        Bu ay: {formatCurrency(biz.currentMonthRevenue)} • {biz.totalAppointments}{' '}
                        randevu
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
