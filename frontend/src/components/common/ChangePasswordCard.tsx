import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input } from '@/components/ui';
import { getApiErrorMessage } from '@/lib/utils';
import { customerService } from '@/services/customerService';
import { useAuthStore } from '@/store/useAuthStore';

export const ChangePasswordCard: React.FC = () => {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toast.error('Mevcut ve yeni şifre alanları zorunludur.');
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      toast.error('Yeni şifre en az 8 karakter olmalı ve büyük harf, küçük harf ile rakam içermelidir.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Yeni şifre ve tekrar alanı eşleşmiyor.');
      return;
    }

    setSaving(true);
    try {
      const res = await customerService.changePassword({ currentPassword, newPassword });
      if (!res.success) {
        toast.error(res.message || 'Şifre güncellenemedi.');
        return;
      }

      toast.success('Şifreniz başarıyla değiştirildi. Güvenlik gereği yeni şifrenizle tekrar giriş yapınız.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      logout();
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Şifre değiştirilirken bir hata oluştu.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-6 dark:border-zinc-800 dark:bg-[#141417]">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#E4E4E7] bg-[#FAF9F6] text-[#C87D55] dark:border-zinc-800 dark:bg-zinc-900">
          <KeyRound className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold text-[#18181B] dark:text-[#FAF9F6]">
            Şifre Değiştir
          </h2>
          <p className="mt-0.5 text-xs text-[#71717A] dark:text-zinc-400">
            Şifreniz değiştiğinde tüm cihazlardaki aktif oturumlarınız güvenlik gereği sonlandırılır.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          label="Mevcut Şifre"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="••••••••"
          leftIcon={<Lock className="h-4 w-4" />}
          autoComplete="current-password"
        />
        <Input
          label="Yeni Şifre"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="En az 8 karakter"
          leftIcon={<Lock className="h-4 w-4" />}
          autoComplete="new-password"
        />
        <Input
          label="Yeni Şifre (Tekrar)"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="••••••••"
          leftIcon={<Lock className="h-4 w-4" />}
          autoComplete="new-password"
        />
        <div className="sm:col-span-3 flex justify-end">
          <Button type="submit" variant="primary" isLoading={saving}>
            Şifreyi Güncelle
          </Button>
        </div>
      </form>
    </section>
  );
};
