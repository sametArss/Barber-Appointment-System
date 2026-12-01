import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Pencil, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui';
import { formatCurrency, getApiErrorMessage } from '@/lib/utils';
import { superAdminService } from '@/services/superAdminService';
import type { SaveSubscriptionPlanRequest, SuperAdminPlanItem } from '@/types/superAdmin';

const EMPTY_FORM: SaveSubscriptionPlanRequest = {
  name: '',
  description: '',
  monthlyPrice: 499,
  annualPrice: 4990,
  maxBranchCount: 1,
  maxStaffPerBranch: 5,
  maxMonthlyAppointments: 500,
  hasSmsNotification: false,
  hasAdvancedReporting: false,
  isActive: true,
};

export const SuperAdminPlansPage: React.FC = () => {
  const [plans, setPlans] = useState<SuperAdminPlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SuperAdminPlanItem | null>(null);
  const [form, setForm] = useState<SaveSubscriptionPlanRequest>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await superAdminService.getPlans();
      if (res.success && res.data) {
        setPlans(res.data);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Abonelik paketleri yüklenemedi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const openCreateModal = () => {
    setEditingPlan(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (plan: SuperAdminPlanItem) => {
    setEditingPlan(plan);
    setForm({
      name: plan.name,
      description: plan.description ?? '',
      monthlyPrice: plan.monthlyPrice,
      annualPrice: plan.annualPrice,
      maxBranchCount: plan.maxBranchCount,
      maxStaffPerBranch: plan.maxStaffPerBranch,
      maxMonthlyAppointments: plan.maxMonthlyAppointments,
      hasSmsNotification: plan.hasSmsNotification,
      hasAdvancedReporting: plan.hasAdvancedReporting,
      isActive: plan.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = editingPlan
        ? await superAdminService.updatePlan(editingPlan.id, form)
        : await superAdminService.createPlan(form);

      if (res.success) {
        toast.success(res.message || 'Paket kaydedildi.');
        setModalOpen(false);
        await loadPlans();
      } else {
        toast.error(res.message || 'Paket kaydedilemedi.');
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Paket kaydedilemedi.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-[#FAF8F5]">
            SaaS Abonelik Paketleri
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            İşletmelerin seçebileceği abonelik planlarını, kotaları ve fiyatları yönetin.
          </p>
        </div>

        <Button
          onClick={openCreateModal}
          className="h-10 gap-2 rounded-xl bg-[#D97706] text-white hover:bg-[#B45309] dark:bg-amber-500 dark:text-slate-950"
        >
          <Plus className="h-4 w-4" />
          Yeni Paket Oluştur
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <Card
              key={plan.id}
              className="flex flex-col justify-between rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65"
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <CardTitle className="font-serif text-xl">{plan.name}</CardTitle>
                  </div>
                  <Badge variant={plan.isActive ? 'success' : 'danger'}>
                    {plan.isActive ? 'Aktif' : 'Pasif'}
                  </Badge>
                </div>
                {plan.description && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {plan.description}
                  </p>
                )}
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="rounded-xl bg-amber-500/10 p-3">
                  <p className="font-serif text-2xl font-bold text-slate-900 dark:text-white">
                    {formatCurrency(plan.monthlyPrice)}
                    <span className="text-xs font-normal text-slate-500"> / ay</span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Yıllık: {formatCurrency(plan.annualPrice)} •{' '}
                    <strong>{plan.activeSubscriberCount}</strong> aktif abone
                  </p>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    Maks. {plan.maxBranchCount} şube
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    Şube başı maks. {plan.maxStaffPerBranch} personel
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    Aylık {plan.maxMonthlyAppointments} randevu
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${plan.hasSmsNotification ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'}`}
                    />
                    SMS Bildirimleri: {plan.hasSmsNotification ? 'Dahil' : 'Yok'}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${plan.hasAdvancedReporting ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'}`}
                    />
                    Gelişmiş Raporlama: {plan.hasAdvancedReporting ? 'Dahil' : 'Yok'}
                  </li>
                </ul>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEditModal(plan)}
                  className="w-full gap-1.5 rounded-xl"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Paketi Düzenle
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <Card className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[24px] bg-white dark:bg-slate-900">
            <form onSubmit={handleSave}>
              <CardHeader className="relative">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  aria-label="Kapat"
                >
                  <X className="h-4 w-4" />
                </button>
                <CardTitle className="font-serif text-xl">
                  {editingPlan ? 'Abonelik Paketini Düzenle' : 'Yeni Abonelik Paketi'}
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Paket Adı
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-white/10 dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Açıklama
                  </label>
                  <input
                    type="text"
                    value={form.description ?? ''}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-white/10 dark:bg-slate-950"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Aylık Fiyat (₺)
                    </label>
                    <input
                      required
                      min={0}
                      type="number"
                      value={form.monthlyPrice}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, monthlyPrice: Number(e.target.value) }))
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-white/10 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Yıllık Fiyat (₺)
                    </label>
                    <input
                      required
                      min={0}
                      type="number"
                      value={form.annualPrice}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, annualPrice: Number(e.target.value) }))
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-white/10 dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Maks. Şube
                    </label>
                    <input
                      required
                      min={1}
                      type="number"
                      value={form.maxBranchCount}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, maxBranchCount: Number(e.target.value) }))
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-white/10 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Şube/Personel
                    </label>
                    <input
                      required
                      min={1}
                      type="number"
                      value={form.maxStaffPerBranch}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, maxStaffPerBranch: Number(e.target.value) }))
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-white/10 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Aylık Randevu
                    </label>
                    <input
                      required
                      min={1}
                      type="number"
                      value={form.maxMonthlyAppointments}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, maxMonthlyAppointments: Number(e.target.value) }))
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-white/10 dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.hasSmsNotification}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, hasSmsNotification: e.target.checked }))
                      }
                    />
                    SMS Bildirimi
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.hasAdvancedReporting}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, hasAdvancedReporting: e.target.checked }))
                      }
                    />
                    Gelişmiş Raporlama
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                    />
                    Aktif Paket
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-3">
                  <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                    Vazgeç
                  </Button>
                  <Button
                    type="submit"
                    isLoading={saving}
                    className="bg-[#D97706] text-white hover:bg-[#B45309] dark:bg-amber-500 dark:text-slate-950"
                  >
                    Kaydet
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
