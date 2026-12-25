import React, { useState } from 'react';
import { Lock, Mail, Phone, User } from 'lucide-react-native';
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
import { validateRegisterForm } from '@/domain/usecases/authValidation';
import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
  MakasLogo,
} from '@/presentation/design-system';
import { useAuthActions } from '@/presentation/features/auth/hooks/useAuthActions';
import { useAppTheme } from '@/presentation/store/useThemeStore';

export interface RegisterScreenProps {
  onSuccess?: () => void;
  onNavigateLogin?: () => void;
  repository?: IAuthRepository;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onSuccess,
  onNavigateLogin,
  repository,
}) => {
  const { colors } = useAppTheme();
  const { registerMutation } = useAuthActions(repository);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<'firstName' | 'lastName' | 'email' | 'phoneNumber' | 'password', string>>
  >({});
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setServerError(null);
    const validation = validateRegisterForm({
      firstName,
      lastName,
      email,
      phoneNumber,
      password,
    });
    setFieldErrors(validation.errors);
    if (!validation.isValid) return;

    try {
      await registerMutation.mutateAsync({
        firstName,
        lastName,
        email,
        phoneNumber,
        password,
      });
      onSuccess?.();
    } catch (error) {
      const appErr = error instanceof AppError ? error : null;
      setServerError(appErr?.message ?? 'Kayıt işlemi tamamlanamadı.');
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
            <MakasLogo size="md" />
            <AppText variant="eyebrow" style={styles.eyebrow}>
              Yeni Hesap
            </AppText>
            <AppText variant="h2">MakasStudio&apos;ya katıl.</AppText>
            <AppText variant="bodyMuted">
              Favori stüdyolarını kaydet, beklemeden randevunu oluştur.
            </AppText>
          </View>

          <AppCard style={styles.formCard}>
            {serverError ? (
              <View
                testID="register-server-error"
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

            <View style={styles.row}>
              <View style={styles.half}>
                <AppInput
                  label="Ad"
                  placeholder="Samet"
                  value={firstName}
                  onChangeText={(val) => {
                    setFirstName(val);
                    if (fieldErrors.firstName)
                      setFieldErrors((p) => ({ ...p, firstName: undefined }));
                  }}
                  leftIcon={<User size={16} color={colors.textSecondary} />}
                  error={fieldErrors.firstName}
                />
              </View>
              <View style={styles.half}>
                <AppInput
                  label="Soyad"
                  placeholder="Arslan"
                  value={lastName}
                  onChangeText={(val) => {
                    setLastName(val);
                    if (fieldErrors.lastName)
                      setFieldErrors((p) => ({ ...p, lastName: undefined }));
                  }}
                  error={fieldErrors.lastName}
                />
              </View>
            </View>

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
              leftIcon={<Mail size={18} color={colors.textSecondary} />}
              error={fieldErrors.email}
            />

            <AppInput
              label="Telefon"
              placeholder="0555 123 45 67"
              value={phoneNumber}
              onChangeText={(val) => {
                setPhoneNumber(val);
                if (fieldErrors.phoneNumber)
                  setFieldErrors((p) => ({ ...p, phoneNumber: undefined }));
              }}
              keyboardType="phone-pad"
              leftIcon={<Phone size={18} color={colors.textSecondary} />}
              error={fieldErrors.phoneNumber}
            />

            <AppInput
              label="Şifre"
              placeholder="En az 6 karakter"
              value={password}
              onChangeText={(val) => {
                setPassword(val);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              isPassword
              leftIcon={<Lock size={18} color={colors.textSecondary} />}
              error={fieldErrors.password}
            />

            <AppButton
              testID="register-submit-button"
              title="Hesap Oluştur"
              variant="primary"
              size="lg"
              fullWidth
              loading={registerMutation.isPending}
              onPress={handleSubmit}
            />
          </AppCard>

          <View style={styles.footerRow}>
            <AppText variant="bodyMuted">Zaten hesabın var mı?</AppText>
            <Pressable onPress={onNavigateLogin} hitSlop={8}>
              <AppText variant="label" color={colors.brandAccent}>
                Giriş Yap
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
    gap: SPACING.lg,
  },
  brandBlock: {
    gap: SPACING.xs + 2,
  },
  eyebrow: {
    marginTop: SPACING.sm,
  },
  formCard: {
    gap: SPACING.md + 2,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  half: {
    flex: 1,
  },
  errorBanner: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.md,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.xs,
  },
});
