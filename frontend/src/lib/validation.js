// Limits mirror the backend DTO attributes (RegisterUserDto, ActivateGroomerDto).

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME = /^[\p{L}\s'-]+$/u;
const PHONE = /^\+?[0-9\s()-]+$/;

export function validateEmail(value) {
  const email = value.trim();
  if (!email) return 'Укажите email.';
  if (email.length > 150 || !EMAIL.test(email)) return 'Проверьте email: например, name@mail.ru.';
  return '';
}

export function validateName(value) {
  const name = value.trim();
  if (name.length < 2) return 'Имя — минимум 2 символа.';
  if (name.length > 100) return 'Имя — не длиннее 100 символов.';
  if (!NAME.test(name)) return 'В имени допустимы буквы, пробел, дефис и апостроф.';
  return '';
}

export function validatePhone(value) {
  const phone = value.trim();
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '').length;
  if (!PHONE.test(phone) || digits < 10 || digits > 15) return 'Телефон: от 10 до 15 цифр, можно +, пробелы, скобки и дефисы.';
  return '';
}

export function validateNewPassword(value, max = 72) {
  if (value.length < 8) return 'Пароль — минимум 8 символов.';
  if (value.length > max) return `Пароль — не длиннее ${max} символов.`;
  return '';
}

export const validateRepeat = (password, repeat) => (password === repeat ? '' : 'Пароли не совпадают.');

/** Drops empty messages: { email: '' } -> {} */
export const compact = (errors) => Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
