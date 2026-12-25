export interface ValidationResult<T extends string> {
  isValid: boolean;
  errors: Partial<Record<T, string>>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TR_PHONE_REGEX = /^(\+?90|0)?5\d{9}$/;

export function normalizePhoneInput(raw: string): string {
  return raw.replace(/[\s()-]/g, '');
}

export function validateLoginForm(input: {
  email: string;
  password: string;
}): ValidationResult<'email' | 'password'> {
  const errors: Partial<Record<'email' | 'password', string>> = {};
  const email = input.email.trim();

  if (!email) {
    errors.email = 'E-posta adresi zorunludur.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Geçerli bir e-posta adresi giriniz.';
  }

  if (!input.password) {
    errors.password = 'Şifre zorunludur.';
  } else if (input.password.length < 6) {
    errors.password = 'Şifre en az 6 karakter olmalıdır.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateRegisterForm(input: {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
}): ValidationResult<'firstName' | 'lastName' | 'email' | 'phoneNumber' | 'password'> {
  const errors: Partial<
    Record<'firstName' | 'lastName' | 'email' | 'phoneNumber' | 'password', string>
  > = {};

  if (input.firstName.trim().length < 2) {
    errors.firstName = 'Ad en az 2 karakter olmalıdır.';
  }
  if (input.lastName.trim().length < 2) {
    errors.lastName = 'Soyad en az 2 karakter olmalıdır.';
  }

  const email = input.email.trim();
  if (!email) {
    errors.email = 'E-posta adresi zorunludur.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Geçerli bir e-posta adresi giriniz.';
  }

  const phone = normalizePhoneInput(input.phoneNumber);
  if (!phone) {
    errors.phoneNumber = 'Telefon numarası zorunludur.';
  } else if (!TR_PHONE_REGEX.test(phone)) {
    errors.phoneNumber = 'Geçerli bir cep telefonu giriniz (05xx xxx xx xx).';
  }

  if (!input.password) {
    errors.password = 'Şifre zorunludur.';
  } else if (input.password.length < 6) {
    errors.password = 'Şifre en az 6 karakter olmalıdır.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateResetPasswordForm(input: {
  email: string;
  resetCode: string;
  newPassword: string;
}): ValidationResult<'email' | 'resetCode' | 'newPassword'> {
  const errors: Partial<Record<'email' | 'resetCode' | 'newPassword', string>> = {};

  if (!EMAIL_REGEX.test(input.email.trim())) {
    errors.email = 'Geçerli bir e-posta adresi giriniz.';
  }
  if (input.resetCode.trim().length < 4) {
    errors.resetCode = 'Doğrulama kodunu giriniz.';
  }
  if (input.newPassword.length < 6) {
    errors.newPassword = 'Yeni şifre en az 6 karakter olmalıdır.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
