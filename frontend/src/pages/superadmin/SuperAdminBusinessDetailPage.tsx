import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Power,
  Scissors,
  Star,
  User,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { MonthlyRevenueChart } from '@/components/superadmin/MonthlyRevenueChart';
import { Badge, Button, Card, CardContent, Skeleton } from '@/components/ui';
import { formatCurrency, getApiErrorMessage } from '@/lib/utils';
import { superAdminService } from '@/services/superAdminService';
import type { SuperAdminBusinessDetail } from '@/types/superAdmin';

export const SuperAdminBusinessDetailPage: React.FC = () => {
  const { businessId } = useParams<{ businessId: string }>();
  const [detail, setDetail] = useState<SuperAdminBusinessDetail | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  const loadDetail = useCallback(
    async (year: number) => {
      if (!businessId) return;
      setLoading(true);
      try {
        const res = await superAdminService.getBusinessDetail(businessId, year);
        if (res.success && res.data) {
          setDetail(res.data);
        }
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'İşletme detayı yüklenemedi.'));
      } finally {
        setLoading(false);
      }
    },
    [businessId],
  );

  useEffect(() => {
    void loadDetail(selectedYear);
  }, [loadDetail, selectedYear]);

  const handleToggleStatus = async () => {
    if (!detail) return;
    setToggling(true);
    try {
      const res = await superAdminService.toggleBusinessStatus(detail.id);
      if (res.success) {
        setDetail((prev) => (prev ? { ...prev, isActive: !prev.isActive } : prev));
        toast.success(res.message || 'İşletme durumu güncellendi.');
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'İşlem başarısız.'));
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (!detail) {
    return (
      <Card className="rounded-2xl">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">İşletme bulunamadı.</p>
          <Link to="/superadmin/businesses">
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl">
              <ArrowLeft className="h-4 w-4" />
              İşletmelere Dön
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const completionRate =
    detail.totalAppointments > 0
      ? Math.round((detail.completedAppointments / detail.totalAppointments) * 100)
      : 0;
  const cancelRate =
    detail.totalAppointments > 0
      ? Math.round(
          ((detail.cancelledAppointments + detail.noShowAppointments) / detail.totalAppointments) *
            100,
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Üst Geri Dönüş & Başlık */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/superadmin/businesses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-amber-700 dark:text-slate-400 dark:hover:text-amber-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Tüm İşletmelere Dön
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-[#FAF8F5]">
              {detail.name}
            </h1>
            <Badge variant={detail.isActive ? 'success' : 'danger'}>
              {detail.isActive ? 'Aktif' : 'Askıda'}
            </Badge>
            <Badge variant="amber">{detail.activePlanName || 'Aktif Paket Yok'}</Badge>
          </div>

          {detail.description && (
            <p className="max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              {detail.description}
            </p>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          isLoading={toggling}
          onClick={() => void handleToggleStatus()}
          className={
            detail.isActive
              ? 'gap-1.5 rounded-xl border-red-200 text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300'
              : 'gap-1.5 rounded-xl border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-300'
          }
        >
          <Power className="h-4 w-4" />
          {detail.isActive ? 'İşletmeyi Askıya Al' : 'İşletmeyi Aktifleştir'}
        </Button>
      </div>

      {/* İletişim & Sahip Kartı */}
      <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-400">
              <User className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                İşletme Sahibi
              </p>
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {detail.ownerName || 'Belirtilmemiş'}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {detail.ownerEmail || detail.email || '—'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
              <Phone className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                İletişim
              </p>
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {detail.phoneNumber}
              </p>
              <p className="flex items-center gap-1 truncate text-xs text-slate-500 dark:text-slate-400">
                <Mail className="h-3 w-3 shrink-0" />
                {detail.email || '—'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Kapasite
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {detail.activeBranches}/{detail.totalBranches} Aktif Şube
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {detail.totalStaff} personel • {detail.totalServices} hizmet
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <Star className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Puan Durumu
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                ★ {detail.averageRating.toFixed(1)} / 5.0
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Toplam {detail.reviewCount} müşteri yorumu
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* İşletme Genel Randevu & Ciro KPI Kartları */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Toplam Randevu</span>
              <CalendarCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-slate-900 dark:text-white">
              {detail.totalAppointments}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {detail.confirmedAppointments} onaylı • {detail.pendingAppointments} bekleyen
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-emerald-500/20 dark:bg-slate-900/65">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Yapılan (Tamamlanan)</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {detail.completedAppointments}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Tamamlanma: %{completionRate}</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-red-500/20 dark:bg-slate-900/65">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>İptal / Gelinmeyen</span>
              <XCircle className="h-4 w-4 text-red-500 dark:text-red-400" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-red-600 dark:text-red-400">
              {detail.cancelledAppointments + detail.noShowAppointments}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {detail.cancelledAppointments} iptal • {detail.noShowAppointments} gelmedi (%{cancelRate})
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Bekleyen / Onaylı</span>
              <Clock className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-slate-900 dark:text-white">
              {detail.pendingAppointments + detail.confirmedAppointments}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Aktif yaklaşan randevular</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/20 dark:bg-slate-900/65">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Toplam Ciro</span>
              <Wallet className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-slate-900 dark:text-white">
              {formatCurrency(detail.totalRevenue)}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-400">
              Bu ay: <strong>{formatCurrency(detail.currentMonthRevenue)}</strong>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 12 Aylık Yıl Bazlı Ciro Grafiği */}
      <MonthlyRevenueChart
        title={`${detail.name} — 12 Aylık Ciro Dağılımı`}
        selectedYear={detail.selectedYear}
        selectedYearRevenue={detail.selectedYearRevenue}
        currentMonthRevenue={detail.currentMonthRevenue}
        previousMonthRevenue={detail.previousMonthRevenue}
        changePercent={detail.monthlyRevenueChangePercent}
        points={detail.monthlyRevenue}
        onYearChange={(yr) => setSelectedYear(yr)}
        loading={loading}
      />

      {/* Şubeler Listesi */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-white">
            Şubeler ({detail.branches.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Her şubenin müşteri vitrin sayfasına direkt gidebilirsiniz
          </span>
        </div>

        {detail.branches.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="py-10 text-center text-sm text-slate-500">
              Bu işletmeye bağlı şube bulunmuyor.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {detail.branches.map((br) => (
              <Card
                key={br.id}
                className="rounded-2xl border-slate-200/80 bg-white/90 transition hover:border-amber-500/40 dark:border-amber-500/15 dark:bg-slate-900/65"
              >
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-lg font-semibold text-slate-900 dark:text-white">
                          {br.name}
                        </h3>
                        <Badge variant={br.isActive ? 'success' : 'danger'}>
                          {br.isActive ? 'Aktif' : 'Pasif'}
                        </Badge>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span className="truncate">
                          {br.district}, {br.city} — {br.address}
                        </span>
                      </p>
                    </div>

                    <a
                      href={`/branch/${br.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#D97706] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-700 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Salon Sitesini Ziyaret Et
                    </a>
                  </div>

                  {/* Şube Özet Satırı */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2.5 py-1 font-semibold text-amber-700 dark:text-amber-300">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {br.averageRating.toFixed(1)} ({br.reviewCount} yorum)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      <strong>{br.staffCount}</strong> personel
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Scissors className="h-3.5 w-3.5 text-slate-400" />
                      <strong>{br.serviceCount}</strong> hizmet
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Wallet className="h-3.5 w-3.5 text-slate-400" />
                      Toplam: <strong>{formatCurrency(br.totalRevenue)}</strong>{' '}
                      <span className="text-emerald-700 dark:text-emerald-400">
                        (Bu ay: <strong>{formatCurrency(br.currentMonthRevenue)}</strong>)
                      </span>
                    </span>
                  </div>

                  {/* Şube Randevu Kırılımı */}
                  <div className="grid grid-cols-4 gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 text-center dark:border-white/10 dark:bg-slate-950/50">
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Toplam</p>
                      <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {br.totalAppointments}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400">Yapılan</p>
                      <p className="mt-0.5 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                        {br.completedAppointments}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-sky-600 dark:text-sky-400">Bekleyen</p>
                      <p className="mt-0.5 text-sm font-bold text-sky-700 dark:text-sky-300">
                        {br.pendingAppointments + br.confirmedAppointments}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-red-600 dark:text-red-400">İptal/Gelmedi</p>
                      <p className="mt-0.5 text-sm font-bold text-red-600 dark:text-red-300">
                        {br.cancelledAppointments + br.noShowAppointments}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
