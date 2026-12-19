import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  Compass,
  Home,
  LogOut,
  UserCircle2,
} from 'lucide-react';
import { MakasLogo } from '@/components/common/MakasLogo';
import { NotificationBell } from '@/components/common/NotificationBell';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/useAuthStore';

const desktopLinks = [
  { to: '/explore', label: 'Salonları Keşfet', icon: Compass },
  { to: '/my-appointments', label: 'Randevularım', icon: CalendarCheck },
  { to: '/profile', label: 'Profilim', icon: UserCircle2 },
];

const mobileLinks = [
  { to: '/', label: 'Vitrin', icon: Home },
  { to: '/explore', label: 'Keşfet', icon: Compass },
  { to: '/my-appointments', label: 'Randevular', icon: CalendarCheck },
  { to: '/profile', label: 'Profil', icon: UserCircle2 },
];

export const CustomerLayout: React.FC = () => {
  const { isAuthenticated, user, hasRole, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const isStaffOrOwner = hasRole(['BusinessOwner', 'BusinessManager', 'Employee']);
  const isSuperAdmin = hasRole('SystemAdmin');
  const canUseCustomerBookings = isAuthenticated;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true, state: null });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#18181B] dark:bg-[#0C0C0E] dark:text-[#FAF9F6] pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0 transition-colors duration-150">
      {/* Sticky 72px Minimal Editorial Header */}
      <header className="sticky top-0 z-40 border-b border-[#E4E4E7] bg-[#FFFFFF]/92 backdrop-blur-md dark:border-zinc-800 dark:bg-[#0C0C0E]/92">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0 transition-opacity hover:opacity-90">
            <MakasLogo size="md" />
          </Link>

          {/* Center Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {desktopLinks
              .filter((item) => canUseCustomerBookings || item.to !== '/my-appointments')
              .map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.to;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-[8px] px-3.5 py-2 text-sm font-medium transition-colors duration-150',
                      isActive
                        ? 'bg-[#18181B]/5 text-[#18181B] font-semibold dark:bg-white/10 dark:text-[#FAF9F6]'
                        : 'text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B] dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100',
                    )}
                  >
                    <Icon className={cn('h-4 w-4', isActive && 'text-[#C87D55]')} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}

            {isStaffOrOwner && (
              <NavLink
                to="/admin/dashboard"
                className="ml-1 inline-flex items-center rounded-[8px] border border-[#C87D55]/30 bg-[#C87D55]/10 px-3.5 py-1.5 text-xs font-semibold text-[#9A5B3A] transition-colors hover:bg-[#C87D55]/15 dark:text-[#E2A17E]"
              >
                Salon Yönetim Paneli
              </NavLink>
            )}

            {isSuperAdmin && (
              <NavLink
                to="/superadmin/dashboard"
                className="ml-1 inline-flex items-center rounded-[8px] border border-[#E4E4E7] bg-[#F4F4F5] px-3.5 py-1.5 text-xs font-semibold text-[#18181B] transition-colors hover:bg-[#E4E4E7] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                SuperAdmin
              </NavLink>
            )}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NotificationBell />

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="hidden sm:flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 py-1 transition-colors hover:border-[#18181B]/30 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#18181B] text-[11px] font-semibold text-[#FAF9F6] dark:bg-[#FAF9F6] dark:text-[#18181B]">
                    {user?.fullName?.charAt(0)?.toUpperCase() ?? 'M'}
                  </div>
                  <span className="max-w-28 truncate text-xs font-medium text-[#18181B] dark:text-zinc-200">
                    {user?.fullName}
                  </span>
                  <Badge variant="amber" className="hidden lg:inline-flex py-0 text-[10px]">
                    {hasRole(['BusinessOwner', 'BusinessManager'])
                      ? 'İşletmeci'
                      : hasRole('Employee')
                        ? 'Uzman'
                        : 'Müşteri'}
                  </Badge>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  title="Güvenli Çıkış"
                  aria-label="Güvenli Çıkış"
                >
                  <LogOut className="h-4 w-4 text-[#71717A] hover:text-[#B91C1C]" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/register?mode=owner"
                  className="hidden lg:inline-flex items-center rounded-[8px] px-3 py-2 text-sm font-medium text-[#71717A] transition-colors hover:text-[#18181B] dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  İşletmeni Ekle
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/login')}
                  className="hidden sm:inline-flex"
                >
                  Giriş Yap
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/register')}
                >
                  Kayıt Ol
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      {/* Minimal Editorial Footer with Legal/KVKK Links */}
      <footer className="hidden border-t border-[#E4E4E7] bg-[#FFFFFF] dark:border-zinc-800 dark:bg-[#141417] md:block">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <MakasLogo size="sm" />
            <span className="text-xs text-[#71717A] dark:text-zinc-400">
              © {new Date().getFullYear()} MakasStudio · Tüm hakları saklıdır.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#71717A] dark:text-zinc-400">
            <Link to="/kvkk" className="transition-colors hover:text-[#18181B] dark:hover:text-zinc-100">
              KVKK Aydınlatma Metni
            </Link>
            <Link to="/gizlilik-politikasi" className="transition-colors hover:text-[#18181B] dark:hover:text-zinc-100">
              Gizlilik Politikası
            </Link>
            <Link to="/kullanim-kosullari" className="transition-colors hover:text-[#18181B] dark:hover:text-zinc-100">
              Kullanım Koşulları
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobil Gezinme"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E4E4E7] bg-[#FFFFFF]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-zinc-800 dark:bg-[#0C0C0E]/95 md:hidden"
      >
        <div className={cn('grid gap-1 px-2 py-1.5', canUseCustomerBookings ? 'grid-cols-4' : 'grid-cols-3')}>
          {mobileLinks
            .filter((item) => canUseCustomerBookings || item.to !== '/my-appointments')
            .map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={cn(
                    'flex flex-col items-center justify-center gap-1 rounded-[8px] py-1.5 text-[11px] font-medium transition-colors duration-150',
                    isActive
                      ? 'text-[#C87D55] font-semibold'
                      : 'text-[#71717A] hover:text-[#18181B] dark:text-zinc-400 dark:hover:text-zinc-200',
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
        </div>
      </nav>
    </div>
  );
};
