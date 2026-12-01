import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Terminal,
  Users,
  X,
} from 'lucide-react';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/useAuthStore';

const superAdminNavItems = [
  { to: '/superadmin/dashboard', label: 'Platform Özeti', icon: LayoutDashboard },
  { to: '/superadmin/businesses', label: 'İşletmeler', icon: Building2 },
  { to: '/superadmin/users', label: 'Kullanıcılar', icon: Users },
  { to: '/superadmin/plans', label: 'Abonelik Paketleri', icon: CreditCard },
  { to: '/superadmin/logs', label: 'Sistem Logları', icon: Terminal },
];

export const SuperAdminLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true, state: null });
  };

  return (
    <div className="flex min-h-screen bg-[#FAFAFA] text-slate-900 transition-colors duration-300 dark:bg-[#0B1120] dark:text-slate-100">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/80 bg-white/90 shadow-sm backdrop-blur-2xl transition-all duration-200 dark:border-amber-500/15 dark:bg-[#0F172A]/95 lg:static',
          collapsed ? 'lg:w-20' : 'lg:w-[250px]',
          mobileMenuOpen ? 'w-[250px] translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200/70 px-4 dark:border-amber-500/15">
          <Link to="/superadmin/dashboard" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-[#D97706] shadow-sm dark:border-amber-400/40 dark:text-amber-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="block font-serif text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                  Barber<span className="text-[#D97706] dark:text-amber-400">SaaS</span>
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">
                  SuperAdmin Portalı
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100 lg:flex"
            aria-label="Menüyü Daralt"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 lg:hidden"
            aria-label="Menüyü Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto p-3">
          {superAdminNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'bg-[#D97706] font-semibold text-white shadow-md shadow-amber-600/20 dark:bg-amber-500 dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white',
                    collapsed && 'lg:justify-center lg:px-2',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-200/70 p-3 dark:border-white/10">
          {!collapsed && user && (
            <div className="mb-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 dark:border-white/10 dark:bg-slate-950/60">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                {user.fullName}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {user.email}
              </p>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className={cn(
              'w-full gap-2 rounded-xl border-red-200 text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/15',
              collapsed && 'lg:px-0',
            )}
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && <span>Çıkış Yap</span>}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-xl dark:border-amber-500/15 dark:bg-[#0F172A]/80 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 dark:border-white/10 dark:text-slate-300 lg:hidden"
              aria-label="Menüyü Aç"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Badge variant="amber" className="gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              SystemAdmin
            </Badge>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/explore"
              className="rounded-xl border border-slate-200/90 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-amber-500/40 hover:text-amber-700 dark:border-white/10 dark:text-slate-300 dark:hover:text-amber-300"
            >
              Müşteri Vitrini
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
