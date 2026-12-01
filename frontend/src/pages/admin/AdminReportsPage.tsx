import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { MonthlyRevenueChart } from '@/components/superadmin/MonthlyRevenueChart';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';
import { formatCurrency, getApiErrorMessage } from '@/lib/utils';
import { adminService } from '@/services/adminService';
import type { DashboardSummaryResponse } from '@/types/dashboard';
import type { BranchResponse } from '@/types/subscription';

export const AdminReportsPage: React.FC = () => {
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);
  const [branches, setBranches] = useState<BranchResponse[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getMyBranches()
      .then((res) => {
        if (res.success && res.data) setBranches(res.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    adminService
      .getDashboardSummary({
        branchId: selectedBranchId || undefined,
        year: selectedYear,
      })
      .then((res) => {
        if (res.success && res.data) {
          setData(res.data);
        }
      })
      .catch((err) => {
        toast.error(getApiErrorMessage(err, 'Raporlar alınamadı.'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [selectedBranchId, selectedYear]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            Gelir &amp; Finansal Analitik
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            Salon cironuz, 12 aylık yıl bazlı gelir dağılımınız, randevu tamamlama oranlarınız ve en çok tercih edilen hizmetleriniz.
          </p>
        </div>

        {branches.length > 0 && (
          <select
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            aria-label="Şube Filtresi"
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="">Tüm Şubeler</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : data ? (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card accent>
              <CardContent className="p-5 space-y-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                  Toplam Ciro
                </span>
                <p className="text-2xl font-black text-amber-600 dark:text-amber-400">
                  {formatCurrency(data.totalRevenue)}
                </p>
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Bu ay: {formatCurrency(data.currentMonthRevenue)}
                </span>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                  Tamamlanan Randevular
                </span>
                <p className="text-2xl font-black text-slate-900 dark:text-zinc-50">
                  {data.completedAppointments}
                </p>
                <span className="text-[10px] text-slate-500">
                  Toplam {data.totalAppointments} rezervasyon arasından
                </span>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                  İptal &amp; Gelmeme Oranı
                </span>
                <p className="text-2xl font-black text-rose-600 dark:text-rose-400">
                  %{data.cancellationRate}
                </p>
                <span className="text-[10px] text-rose-500">
                  {data.cancelledAppointments} iptal • {data.noShowAppointments} No-Show
                </span>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                  Müşteri Memnuniyeti
                </span>
                <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
                  {data.averageRating > 0 ? `${data.averageRating.toFixed(1)} / 5.0` : '—'}
                </p>
                <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                  Müşteri değerlendirmeleri
                </span>
              </CardContent>
            </Card>
          </div>

          <MonthlyRevenueChart
            title="12 Aylık Salon Ciro Dağılımı"
            selectedYear={data.selectedYear}
            selectedYearRevenue={data.selectedYearRevenue}
            currentMonthRevenue={data.currentMonthRevenue}
            previousMonthRevenue={data.previousMonthRevenue}
            changePercent={data.monthlyRevenueChangePercent}
            points={data.monthlyRevenue}
            onYearChange={(yr) => setSelectedYear(yr)}
            loading={loading}
          />

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">En Çok Tercih Edilen Hizmetler</CardTitle>
                <CardDescription>Gelir getiren popüler bakımlar.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.topServices.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">Veri bulunamadı.</p>
                ) : (
                  data.topServices.map((srv) => (
                    <div
                      key={srv.serviceId}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/60 text-xs"
                    >
                      <span className="font-bold text-slate-800 dark:text-zinc-200">
                        {srv.serviceName}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">{srv.appointmentCount} Adet</span>
                        <span className="font-extrabold text-amber-600 dark:text-amber-400">
                          {formatCurrency(srv.totalRevenue)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Personel Ciro Dağılımı</CardTitle>
                <CardDescription>Berber bazlı hizmet performansları.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.staffPerformances.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">Veri bulunamadı.</p>
                ) : (
                  data.staffPerformances.map((st) => (
                    <div
                      key={st.staffProfileId}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/60 text-xs"
                    >
                      <span className="font-bold text-slate-800 dark:text-zinc-200">
                        {st.staffFullName}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">{st.completedAppointments} Randevu</span>
                        <span className="font-extrabold text-amber-600 dark:text-amber-400">
                          {formatCurrency(st.totalRevenue)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
};
