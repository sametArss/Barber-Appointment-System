import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/utils';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/useAuthStore';

interface GoogleSignInButtonProps {
  mode?: 'signin' | 'signup';
  redirectPath?: string;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  mode = 'signin',
  redirectPath,
}) => {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [submitting, setSubmitting] = useState(false);

  if (!clientId) {
    if (!import.meta.env.DEV) {
      return null;
    }
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-2.5 text-center text-[11px] text-slate-500 dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-400">
        Google ile {mode === 'signup' ? 'kayıt' : 'giriş'} hazır — etkinleştirmek için{' '}
        <code className="font-mono font-semibold text-amber-700 dark:text-amber-400">
          GOOGLE_CLIENT_ID
        </code>{' '}
        ekleyin.
      </div>
    );
  }

  const handleSuccess = async (credential?: string) => {
    if (!credential) {
      toast.error('Google kimlik bilgisi alınamadı.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authService.googleLogin(credential);
      if (!res.success || !res.data) {
        toast.error(res.message || 'Google ile giriş başarısız.');
        return;
      }

      setAuth(res.data);
      toast.success(res.message || 'Google ile giriş başarılı!');

      const roles = res.data.roles ?? [];
      if (roles.includes('SystemAdmin')) {
        navigate('/superadmin/dashboard', { replace: true });
      } else if (
        roles.includes('BusinessOwner') ||
        roles.includes('BusinessManager') ||
        roles.includes('Employee')
      ) {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate(redirectPath || '/explore', { replace: true });
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Google ile giriş yapılamadı.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative flex items-center justify-center">
        <div className="w-full border-t border-slate-200 dark:border-white/10" />
        <span className="absolute bg-white px-3 text-[11px] font-medium text-slate-400 dark:bg-slate-900 dark:text-slate-500">
          veya
        </span>
      </div>

      <div className={`flex justify-center ${submitting ? 'pointer-events-none opacity-60' : ''}`}>
        <GoogleLogin
          onSuccess={(cred) => {
            void handleSuccess(cred.credential);
          }}
          onError={() => {
            toast.error('Google oturum penceresi kapatıldı veya başarısız oldu.');
          }}
          text={mode === 'signup' ? 'signup_with' : 'signin_with'}
          shape="pill"
          size="large"
          width="320"
        />
      </div>
    </div>
  );
};
