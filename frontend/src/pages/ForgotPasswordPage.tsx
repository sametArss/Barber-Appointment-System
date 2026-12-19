import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, Mail, Scissors, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui';
import { getApiErrorMessage } from '@/lib/utils';
import { authService } from '@/services/authService';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Lütfen e-posta adresinizi girin.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      toast.success(res.message || 'Sıfırlama kodu e-posta adresinize gönderildi.');
      setStep('reset');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Sıfırlama kodu gönderilemedi.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetCode.trim().length !== 6) {
      toast.error('Lütfen 6 haneli sıfırlama kodunu girin.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('Yeni şifre en az 8 karakter olmalı ve büyük/küçük harf ile rakam içermelidir.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.resetPassword({
        email: email.trim(),
        resetCode: resetCode.trim(),
        newPassword,
      });
      if (!res.success) {
        toast.error(res.message || 'Şifre sıfırlanamadı.');
        return;
      }
      toast.success(res.message || 'Şifreniz başarıyla sıfırlandı!');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Şifre sıfırlama başarısız.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4 py-10 dark:bg-[#0B0F19]">
      <div className="w-full max-w-md rounded-[28px] border border-slate-200/80 bg-white/95 p-8 shadow-xl backdrop-blur-xl dark:border-amber-500/20 dark:bg-slate-900/90">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Scissors className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-slate-900 dark:text-white">
              Şifre Sıfırlama
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {step === 'request'
                ? 'Kayıtlı e-posta adresinize 6 haneli doğrulama kodu gönderin.'
                : 'E-postanıza gelen 6 haneli kodu ve yeni şifrenizi girin.'}
            </p>
          </div>
        </div>

        {step === 'request' ? (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="fp-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                E-posta Adresi
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="fp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@mail.com"
                  className="h-12 w-full rounded-[16px] border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-900 focus:border-[#D97706] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-100"
                />
              </div>
            </div>

            <Button
              type="submit"
              isLoading={loading}
              className="h-12 w-full gap-2 rounded-[16px] bg-[#D97706] font-semibold text-white hover:bg-[#B45309] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              <KeyRound className="h-4 w-4" />
              Sıfırlama Kodu Gönder
            </Button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="fp-code"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                6 Haneli Doğrulama Kodu
              </label>
              <div className="relative">
                <ShieldCheck className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="fp-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="h-12 w-full rounded-[16px] border border-slate-200 bg-slate-50 pl-11 pr-4 font-mono text-sm tracking-widest text-slate-900 focus:border-[#D97706] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="fp-new-password"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Yeni Şifre (en az 8 karakter, büyük/küçük harf ve rakam)
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="fp-new-password"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-[16px] border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-900 focus:border-[#D97706] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-100"
                />
              </div>
            </div>

            <Button
              type="submit"
              isLoading={loading}
              className="h-12 w-full gap-2 rounded-[16px] bg-[#D97706] font-semibold text-white hover:bg-[#B45309] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              Şifremi Güncelle
            </Button>

            <button
              type="button"
              onClick={() => setStep('request')}
              className="w-full text-center text-xs font-medium text-slate-500 hover:text-amber-600 dark:text-slate-400"
            >
              Farklı e-posta ile tekrar dene
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-slate-200/80 pt-4 text-center dark:border-white/10">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 hover:text-amber-700 dark:text-amber-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Giriş sayfasına dön
          </Link>
        </div>
      </div>
    </div>
  );
};
