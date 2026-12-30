/** The problem of each field, by field name. Empty when the form can be sent. */
export type Errors<Field extends string> = Partial<Record<Field, string>>;

export const EMAIL_NOT_VALID = 'Enter an email like name@example.com';
export const WRONG_CODE = 'This code is wrong or has expired';

// Python counts an emoji as one character, and so does spreading a string.
const lengthOf = (text: string) => [...text].length;

/** Removes the spaces people add by accident. Passwords stay as they were typed. */
export function cleanValues<Values extends Record<string, string>>(values: Values): Values {
  const clean = (name: string, value: string) => {
    if (name === 'code') return value.replace(/\s/g, '');
    return name === 'name' || name === 'email' ? value.trim() : value;
  };
  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, clean(name, value)]),
  ) as Values;
}

// The limits are the ones in src/routes/schemes/user.py.

function nameError(name: string) {
  if (!name) return 'Enter your name';
  if (lengthOf(name) > 100) return 'Use 100 characters or fewer';
}

function emailError(email: string) {
  if (!email) return 'Enter your email';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return EMAIL_NOT_VALID;
}

function newPasswordError(chosen: string) {
  if (lengthOf(chosen) < 8) return 'Use at least 8 characters';
  if (lengthOf(chosen) > 128) return 'Use 128 characters or fewer';
}

function codeError(code: string) {
  if (/[^0-9]/.test(code)) return 'The code has only numbers';
  if (code.length < 4 || code.length > 10) return 'Enter the code from the email';
}

function onlyErrors<Field extends string>(all: Record<Field, string | undefined>): Errors<Field> {
  return Object.fromEntries(Object.entries(all).filter(([, error]) => error)) as Errors<Field>;
}

export type SignInValues = { email: string; password: string };
export type CreateAccountValues = { name: string; email: string; password: string };
export type EmailValues = { email: string };
export type VerifyEmailValues = { email: string; code: string };
export type ResetPasswordValues = { email: string; code: string; new_password: string };

export const validateSignIn = ({ email, password }: SignInValues) =>
  onlyErrors({
    email: emailError(email),
    password: password ? undefined : 'Enter your password',
  });

export const validateCreateAccount = ({ name, email, password }: CreateAccountValues) =>
  onlyErrors({
    name: nameError(name),
    email: emailError(email),
    password: newPasswordError(password),
  });

export const validateEmail = ({ email }: EmailValues) => onlyErrors({ email: emailError(email) });

export const validateVerifyEmail = ({ email, code }: VerifyEmailValues) =>
  onlyErrors({ email: emailError(email), code: codeError(code) });

export const validateResetPassword = ({ email, code, new_password }: ResetPasswordValues) =>
  onlyErrors({
    email: emailError(email),
    code: codeError(code),
    new_password: newPasswordError(new_password),
  });
