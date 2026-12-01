import { useCallback, useEffect, useState } from 'react';
import { LockOpen, Power, Search, User } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, Skeleton } from '@/components/ui';
import { getApiErrorMessage } from '@/lib/utils';
import { superAdminService } from '@/services/superAdminService';
import { useAuthStore } from '@/store/useAuthStore';
import type { SuperAdminUserItem } from '@/types/superAdmin';

const PAGE_SIZE = 20;
const ROLE_OPTIONS = [
  { value: '', label: 'Tümü' },
  { value: 'Customer', label: 'Müşteri' },
  { value: 'Employee', label: 'Çalışan' },
  { value: 'BusinessOwner', label: 'Salon Sahibi' },
  { value: 'SystemAdmin', label: 'SuperAdmin' },
];

export const SuperAdminUsersPage: React.FC = () => {
  const currentUserId = useAuthStore((s) => s.user?.id ?? null);
  const [items, setItems] = useState<SuperAdminUserItem[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = useCallback(
    async (skip = 0, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const res = await superAdminService.getUsers({
          search: search.trim() || undefined,
          role: roleFilter || undefined,
          skip,
          take: PAGE_SIZE,
        });
        if (res.success && res.data) {
          const incoming = res.data;
          setHasMore(incoming.length === PAGE_SIZE);
          setItems((prev) => (append ? [...prev, ...incoming] : incoming));
        }
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'Kullanıcılar yüklenemedi.'));
      } finally {
        if (append) setLoadingMore(false);
        else setLoading(false);
      }
    },
    [search, roleFilter],
  );

  useEffect(() => {
    void loadUsers(0, false);
  }, [loadUsers]);

  const handleToggleStatus = async (user: SuperAdminUserItem) => {
    setBusyId(user.id);
    try {
      const res = await superAdminService.toggleUserStatus(user.id);
      if (res.success) {
        setItems((prev) =>
          prev.map((x) => (x.id === user.id ? { ...x, isActive: !x.isActive } : x)),
        );
        toast.success(res.message || 'Kullanıcı durumu güncellendi.');
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Kullanıcı durumu güncellenemedi.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleUnlock = async (user: SuperAdminUserItem) => {
    setBusyId(user.id);
    try {
      const res = await superAdminService.unlockUser(user.id);
      if (res.success) {
        setItems((prev) =>
          prev.map((x) => (x.id === user.id ? { ...x, isLockedOut: false } : x)),
        );
        toast.success(res.message || 'Hesap kilidi açıldı.');
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Kilit açılamadı.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-[#FAF8F5]">
          Kullanıcı Yönetimi
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Platformdaki tüm kullanıcıları rol bazlı filtreleyin, pasife alın veya kilitli hesapları açın.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ad, soyad, e-posta veya telefon ara..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm dark:border-white/10 dark:bg-slate-900/70"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ROLE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRoleFilter(opt.value)}
              className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                roleFilter === opt.value
                  ? 'border-[#D97706] bg-[#D97706] text-white dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                  : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="rounded-2xl">
          <CardContent className="py-12 text-center text-sm text-slate-500">
            Arama kriterlerine uygun kullanıcı bulunamadı.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((u) => {
            const isSelf = u.id === currentUserId;
            return (
              <Card
                key={u.id}
                className="rounded-2xl border-slate-200/80 bg-white/90 dark:border-amber-500/15 dark:bg-slate-900/65"
              >
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {u.fullName || 'İsimsiz Kullanıcı'}
                        </p>
                        <Badge variant={u.isActive ? 'success' : 'danger'}>
                          {u.isActive ? 'Aktif' : 'Pasif'}
                        </Badge>
                        {u.isLockedOut && <Badge variant="danger">Kilitli</Badge>}
                        {u.roles.map((r) => (
                          <Badge key={r} variant="amber">
                            {r}
                          </Badge>
                        ))}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {u.email} {u.phoneNumber ? `• ${u.phoneNumber}` : ''}
                        {u.businessName ? ` • ${u.businessName}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {u.isLockedOut && (
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={busyId === u.id}
                        onClick={() => void handleUnlock(u)}
                        className="gap-1.5 rounded-xl border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-400/40 dark:text-amber-300"
                      >
                        <LockOpen className="h-3.5 w-3.5" />
                        Kilidi Aç
                      </Button>
                    )}

                    {!isSelf && (
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={busyId === u.id}
                        onClick={() => void handleToggleStatus(u)}
                        className={
                          u.isActive
                            ? 'gap-1.5 rounded-xl border-red-200 text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300'
                            : 'gap-1.5 rounded-xl border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-300'
                        }
                      >
                        <Power className="h-3.5 w-3.5" />
                        {u.isActive ? 'Pasife Al' : 'Aktifleştir'}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="sm"
                isLoading={loadingMore}
                onClick={() => void loadUsers(items.length, true)}
                className="rounded-xl"
              >
                Daha Fazla Kullanıcı Yükle
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
