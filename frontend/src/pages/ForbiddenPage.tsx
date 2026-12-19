import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MakasLogo } from '@/components/common/MakasLogo';
import { Button } from '@/components/ui';
import { useAuthStore } from '@/store/useAuthStore';
import type { Role } from '@/types/auth';

export interface ForbiddenPageProps {
  allowedRoles?: Role[];
}

export const ForbiddenPage: React.FC<ForbiddenPageProps> = ({ allowedRoles }) => {
  const navigate = useNavigate();
  const { user, hasRole, logout } = useAuthStore();

  const isSuperAdmin = hasRole('SystemAdmin');
  const isStaffOrOwner = hasRole(['BusinessOwner', 'BusinessManager', 'Employee']);
  const homePath = isSuperAdmin
    ? '/superadmin/dashboard'
    : isStaffOrOwner
      ? '/admin/dashboard'
      : '/explore';
  const homeLabel = isSuperAdmin
    ? 'SuperAdmin Paneline Dön'
    : isStaffOrOwner
      ? 'Salon Paneline Dön'
      : 'Keşfet Sayfasına Dön';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4 py-12 dark:bg-[#0C0C0E]">
      <div className="w-full max-w-md rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-8 text-center dark:border-zinc-800 dark:bg-[#141417]">
        <div className="mx-auto mb-5 flex justify-center">
          <MakasLogo size="lg" showWordmark={false} />
        </div>

        <p className="font-display text-4xl font-bold tracking-[-0.02em] text-[#C87D55] tabular-nums">
          403
        </p>

        <h1 className="mt-2 font-display text-xl font-semibold text-[#18181B] dark:text-[#FAF9F6]">
          Erişim izniniz yok
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-[#71717A] dark:text-zinc-400">
          Aktif rolünüz ({user?.roles?.join(', ') || 'Misafir'}) bu ekranı görüntülemek için yeterli yetkiye sahip değil.
        </p>

        {allowedRoles && allowedRoles.length > 0 && (
          <p className="mt-2 text-xs text-[#71717A]">
            Gerekli roller: {allowedRoles.join(', ')}
          </p>
        )}

        <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => navigate(homePath, { replace: true })}
          >
            <ArrowLeft className="h-4 w-4" />
            {homeLabel}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              logout();
              navigate('/login', { replace: true, state: null });
            }}
          >
            Farklı Hesap
          </Button>
        </div>
      </div>
    </div>
  );
};
