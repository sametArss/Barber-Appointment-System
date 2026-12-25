import React, { useState } from 'react';
import { Lock, Mail } from 'lucide-react-native';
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
import { validateLoginForm } from '@/domain/usecases/authValidation';
import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
  MakasLogo,
} from '@/presentation/design-system';
import { useAuthActions } from '@/presentation/features/auth/hooks/useAuthActions';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export interface LoginScreenProps {
  onSuccess?: () => void;
  onNavigateRegister?: () => void;
  onNavigateForgotPassword?: () => void;
  repository?: IAuthRepository;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onSuccess,
  onNavigateRegister,
  onNavigateForgotPassword,
  repository,
}) => {
  const { colors } = useAppTheme();
  const { loginMutation } = useAuthActions(repository);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setServerError(null);
    const validation = validateLoginForm({ email, password });
    setFieldErrors(validation.errors);
    if (!validation.isValid) return;

    try {
      await loginMutation.mutateAsync({ email, password });
      onSuccess?.();
    } catch (error) {
      const appErr = error instanceof AppError ? error : null;
      setServerError(appErr?.message ?? 'Giriş yapılamadı. Bilgilerinizi kontrol edin.');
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
          <View style={styles.brandBlock}>
            <MakasLogo size="lg" />
            <AppText variant="eyebrow" style={styles.eyebrow}>
              Berber & Bakım Stüdyoları
            </AppText>
            <AppText variant="display">Tekrar hoş geldin.</AppText>
            <AppText variant="bodyMuted">
              Randevularını yönetmek veya yakınındaki stüdyolardan saniyeler içinde yer ayırtmak
              için giriş yap.
            </AppText>
          </View>

          <AppCard style={styles.formCard}>
            {serverError ? (
              <View
                testID="login-server-error"
                style={[
                  styles.errorBanner,
                  { backgroundColor: colors.dangerBg, borderColor: colors.danger },
                ]}
              >
                <AppText variant="caption" color={colors.danger}>
                  {serverError}
                </AppText>
              </View>
            ) : null}

            <AppInput
              label="E-posta"
              placeholder="ornek@mail.com"
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              leftIcon={<Mail size={18} color={colors.textSecondary} />}
              error={fieldErrors.email}
            />

            <AppInput
              label="Şifre"
              placeholder="••••••••"
              value={password}
              onChangeText={(val) => {
                setPassword(val);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              isPassword
              textContentType="password"
              leftIcon={<Lock size={18} color={colors.textSecondary} />}
              error={fieldErrors.password}
            />

            <Pressable
              onPress={onNavigateForgotPassword}
              style={styles.forgotLink}
              hitSlop={8}
            >
              <AppText variant="label" color={colors.brandAccent}>
                Şifremi unuttum
              </AppText>
            </Pressable>

            <AppButton
              testID="login-submit-button"
              title="Giriş Yap"
              variant="primary"
              size="lg"
              fullWidth
              loading={loginMutation.isPending}
              onPress={handleSubmit}
            />
          </AppCard>

          <View style={styles.footerRow}>
            <AppText variant="bodyMuted">Henüz hesabın yok mu?</AppText>
            <Pressable onPress={onNavigateRegister} hitSlop={8}>
              <AppText variant="label" color={colors.brandAccent}>
                Kayıt Ol
              </AppText>
            </Pressable>
          </View>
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
    justifyContent: 'center',
    padding: SPACING.xl,
    gap: SPACING.xl,
  },
  brandBlock: {
    gap: SPACING.sm,
  },
  eyebrow: {
    marginTop: SPACING.md,
  },
  formCard: {
    gap: SPACING.lg,
  },
  errorBanner: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.md,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: -SPACING.xs,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.xs,
  },
});
