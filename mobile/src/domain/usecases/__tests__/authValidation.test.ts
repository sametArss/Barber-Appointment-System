import {
  normalizePhoneInput,
  validateLoginForm,
  validateRegisterForm,
  validateResetPasswordForm,
} from '@/domain/usecases/authValidation';

describe('authValidation use-cases', () => {
  it('validates login email and password rules', () => {
    const empty = validateLoginForm({ email: '', password: '' });
    expect(empty.isValid).toBe(false);
    expect(empty.errors.email).toBeTruthy();
    expect(empty.errors.password).toBeTruthy();

    const invalidEmail = validateLoginForm({ email: 'not-an-email', password: '123' });
    expect(invalidEmail.isValid).toBe(false);
    expect(invalidEmail.errors.email).toContain('Geçerli');
    expect(invalidEmail.errors.password).toContain('6 karakter');

    const ok = validateLoginForm({ email: 'samet@makasstudio.com', password: 'Password123' });
    expect(ok.isValid).toBe(true);
    expect(ok.errors).toEqual({});
  });

  it('normalizes and validates Turkish mobile numbers on register', () => {
    expect(normalizePhoneInput('0555 123 45 67')).toBe('05551234567');

    const badPhone = validateRegisterForm({
      firstName: 'Samet',
      lastName: 'Arslan',
      email: 'samet@makasstudio.com',
      phoneNumber: '12345',
      password: 'Password123',
    });
    expect(badPhone.isValid).toBe(false);
    expect(badPhone.errors.phoneNumber).toBeTruthy();

    const valid = validateRegisterForm({
      firstName: 'Samet',
      lastName: 'Arslan',
      email: 'samet@makasstudio.com',
      phoneNumber: '+90 555 123 45 67',
      password: 'Password123',
    });
    expect(valid.isValid).toBe(true);
  });

  it('validates reset password form', () => {
    const invalid = validateResetPasswordForm({
      email: 'bad',
      resetCode: '12',
      newPassword: '123',
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors.email).toBeTruthy();
    expect(invalid.errors.resetCode).toBeTruthy();
    expect(invalid.errors.newPassword).toBeTruthy();

    const valid = validateResetPasswordForm({
      email: 'samet@makasstudio.com',
      resetCode: '123456',
      newPassword: 'NewPassword123',
    });
    expect(valid.isValid).toBe(true);
  });
});
