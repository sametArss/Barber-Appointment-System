import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react-native';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppError } from '@/core/error/AppError';
import { RADIUS, SPACING } from '@/core/theme/tokens';
import type { IAuthRepository } from '@/domain/repositories/IAuthRepository';
import { validateResetPasswordForm } from '@/domain/usecases/authValidation';
import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
} from '@/presentation/design-system';
import { useAuthActions } from '@/presentation/features/auth/hooks/useAuthActions';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export interface ForgotPasswordScreenProps {
  onBackToLogin?: () => void;
  repository?: IAuthRepository;
}

export const ForgotPasswordScreen: React.FC<ForgotPasswordScreenProps> = ({
  onBackToLogin,
  repository,
}) => {
  const { colors } = useAppTheme();
  const { forgotPasswordMutation, resetPasswordMutation } = useAuthActions(repository);

  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<'email' | 'resetCode' | 'newPassword', string>>
  >({});
  const [banner, setBanner] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const handleRequestCode = async () => {
    setBanner(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldErrors({ email: 'Geçerli bir e-posta adresi giriniz.' });
      return;
    }
    setFieldErrors({});
    try {
      const msg = await forgotPasswordMutation.mutateAsync(email);
      setBanner({ type: 'success', message: msg });
      setStep('reset');
    } catch (error) {
      const appErr = error instanceof AppError ? error : null;
      setBanner({
        type: 'error',
        message: appErr?.message ?? 'Doğrulama kodu gönderilemedi.',
      });
    }
  };

  const handleResetPassword = async () => {
    setBanner(null);
    const validation = validateResetPasswordForm({ email, resetCode, newPassword });
    setFieldErrors(validation.errors);
    if (!validation.isValid) return;

    try {
      const msg = await resetPasswordMutation.mutateAsync({
        email,
        resetCode,
        newPassword,
      });
      setBanner({ type: 'success', message: msg });
      onBackToLogin?.();
    } catch (error) {
      const appErr = error instanceof AppError ? error : null;
      setBanner({
        type: 'error',
        message: appErr?.message ?? 'Şifre sıfırlanamadı.',
      });
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable onPress={onBackToLogin} style={styles.backRow} hitSlop={8}>
            <ArrowLeft size={18} color={colors.textPrimary} />
            <AppText variant="label">Giriş ekranına dön</AppText>
          </Pressable>

          <View style={styles.headerBlock}>
            <AppText variant="eyebrow">Hesap Kurtarma</AppText>
            <AppText variant="h2">
              {step === 'request' ? 'Şifreni sıfırla' : 'Yeni şifre belirle'}
            </AppText>
            <AppText variant="bodyMuted">
              {step === 'request'
                ? 'Kayıtlı e-posta adresini gir, doğrulama kodunu gönderelim.'
                : 'E-postana gelen doğrulama kodunu ve yeni şifreni gir.'}
            </AppText>
          </View>

          <AppCard style={styles.card}>
            {banner ? (
              <View
                style={[
                  styles.banner,
                  {
                    backgroundColor:
                      banner.type === 'error' ? colors.dangerBg : colors.successBg,
                    borderColor: banner.type === 'error' ? colors.danger : colors.success,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  color={banner.type === 'error' ? colors.danger : colors.success}
                >
                  {banner.message}
                </AppText>
              </View>
            ) : null}

            <AppInput
              label="E-posta"
              placeholder="ornek@mail.com"
              value={email}
              onChangeText={setEmail}
              editable={step === 'request'}
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Mail size={18} color={colors.textSecondary} />}
              error={fieldErrors.email}
            />

            {step === 'reset' ? (
              <>
                <AppInput
                  label="Doğrulama Kodu"
                  placeholder="6 haneli kod"
                  value={resetCode}
                  onChangeText={setResetCode}
                  keyboardType="number-pad"
                  leftIcon={<KeyRound size={18} color={colors.textSecondary} />}
                  error={fieldErrors.resetCode}
                />

                <AppInput
                  label="Yeni Şifre"
                  placeholder="En az 6 karakter"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  isPassword
                  leftIcon={<Lock size={18} color={colors.textSecondary} />}
                  error={fieldErrors.newPassword}
                />
              </>
            ) : null}

            <AppButton
              title={step === 'request' ? 'Doğrulama Kodu Gönder' : 'Şifremi Güncelle'}
              variant="primary"
              size="lg"
              fullWidth
              loading={
                step === 'request'
                  ? forgotPasswordMutation.isPending
                  : resetPasswordMutation.isPending
              }
              onPress={step === 'request' ? handleRequestCode : handleResetPassword}
            />
          </AppCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: SPACING.xl,
    gap: SPACING.xl,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    alignSelf: 'flex-start',
  },
  headerBlock: {
    gap: SPACING.sm,
  },
  card: {
    gap: SPACING.lg,
  },
  banner: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.md,
  },
});
