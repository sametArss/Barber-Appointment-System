import { BarChart3, ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { formatCurrency } from '@/lib/utils';
import type { MonthlyRevenuePoint } from '@/types/superAdmin';

interface MonthlyRevenueChartProps {
  title?: string;
  selectedYear: number;
  selectedYearRevenue: number;
  currentMonthRevenue: number;
  previousMonthRevenue: number;
  changePercent: number | null;
  points: MonthlyRevenuePoint[];
  onYearChange: (year: number) => void;
  loading?: boolean;
}

export const MonthlyRevenueChart: React.FC<MonthlyRevenueChartProps> = ({
  title = '12 Aylık Ciro Dağılımı',
  selectedYear,
  selectedYearRevenue,
  currentMonthRevenue,
  previousMonthRevenue,
  changePercent,
  points,
  onYearChange,
  loading = false,
}) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const maxRevenue = Math.max(...points.map((p) => p.revenue), 1);
  const totalYearAppointments = points.reduce((sum, p) => sum + p.completedAppointments, 0);

  const isPositive = (changePercent ?? 0) >= 0;

  return (
    <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 font-serif text-lg">
            <BarChart3 className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            {title} ({selectedYear})
          </CardTitle>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {selectedYear} Toplamı:{' '}
              <strong className="text-slate-900 dark:text-white">
                {formatCurrency(selectedYearRevenue)}
              </strong>{' '}
              ({totalYearAppointments} tamamlanan)
            </span>
            <span>
              Bu Ay:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {formatCurrency(currentMonthRevenue)}
              </strong>
            </span>
            {changePercent !== null && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                  isPositive
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-red-500/15 text-red-700 dark:text-red-300'
                }`}
                title={`Geçen ay: ${formatCurrency(previousMonthRevenue)}`}
              >
                {isPositive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {isPositive ? '+' : ''}
                {changePercent}% geçen aya göre
              </span>
            )}
          </div>
        </div>

        {/* Yıl Seçici */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-white/10 dark:bg-slate-950/60">
          <button
            type="button"
            disabled={loading || selectedYear <= 2022}
            onClick={() => onYearChange(selectedYear - 1)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Önceki Yıl"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[52px] text-center font-mono text-xs font-bold text-slate-900 dark:text-white">
            {selectedYear}
          </span>
          <button
            type="button"
            disabled={loading || selectedYear >= currentYear + 1}
            onClick={() => onYearChange(selectedYear + 1)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Sonraki Yıl"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        <div className="overflow-x-auto pb-1">
          <div className="grid min-w-[600px] grid-cols-12 items-end gap-2 pt-6">
            {points.map((pt) => {
              const heightPercent =
                pt.revenue > 0 ? Math.max(8, Math.round((pt.revenue / maxRevenue) * 100)) : 3;
              const isCurrent = pt.year === currentYear && pt.month === currentMonth;

              return (
                <div
                  key={`${pt.year}-${pt.month}`}
                  className="group flex flex-col items-center gap-1.5"
                >
                  <div className="text-center text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                    {pt.revenue > 0 ? formatCurrency(pt.revenue) : '₺0'}
                  </div>

                  <div className="relative flex h-40 w-full items-end justify-center rounded-xl bg-slate-100/80 p-1 dark:bg-slate-950/60">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      title={`${pt.label} ${pt.year}: ${formatCurrency(pt.revenue)} (${pt.completedAppointments} tamamlanan randevu)`}
                      className={`w-full rounded-lg transition-all duration-300 ${
                        pt.revenue === 0
                          ? 'bg-slate-300/60 dark:bg-slate-700/40'
                          : isCurrent
                            ? 'bg-gradient-to-t from-[#D97706] to-amber-400 shadow-md shadow-amber-500/25'
                            : 'bg-gradient-to-t from-amber-600/80 to-amber-400/80 group-hover:from-[#D97706] group-hover:to-amber-400'
                      }`}
                    />
                  </div>

                  <div className="text-center">
                    <span
                      className={`block text-[11px] font-semibold ${
                        isCurrent
                          ? 'text-[#D97706] dark:text-amber-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {pt.label}
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      {pt.completedAppointments} rnd
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
