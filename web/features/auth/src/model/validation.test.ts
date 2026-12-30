import { expect, test } from 'vitest';
import {
  cleanValues,
  validateCreateAccount,
  validateEmail,
  validateResetPassword,
  validateSignIn,
  validateVerifyEmail,
} from './validation';

const email = 'sara@example.com';
const code = '123456';
const good = 'x'.repeat(8);

test('spaces are removed where people add them by accident, never from a password', () => {
  const typed = { name: ' Sara ', email: ` ${email} `, code: ' 123 456 ' };
  expect(cleanValues(typed)).toEqual({ name: 'Sara', email, code });
  const secrets = { password: ' a b ', new_password: ' c d ' };
  expect(cleanValues(secrets)).toEqual(secrets);
});

test('correct values have no errors', () => {
  expect(validateSignIn({ email, password: 'x' })).toEqual({});
  expect(validateCreateAccount({ name: 'Sara', email, password: good })).toEqual({});
  expect(validateVerifyEmail({ email, code })).toEqual({});
  expect(validateEmail({ email })).toEqual({});
  expect(validateResetPassword({ email, code, new_password: good })).toEqual({});
});

test('every empty field has its own message', () => {
  const empty = { name: '', email: '', password: '', code: '', new_password: '' };
  const enterEmail = 'Enter your email';
  const tooShort = 'Use at least 8 characters';
  const enterCode = 'Enter the code from the email';
  const enterPhrase = 'Enter your password';
  expect(validateSignIn(empty)).toEqual({ email: enterEmail, password: enterPhrase });
  expect(validateCreateAccount(empty)).toEqual({
    name: 'Enter your name',
    email: enterEmail,
    password: tooShort,
  });
  expect(validateVerifyEmail(empty)).toEqual({ email: enterEmail, code: enterCode });
  expect(validateEmail(empty)).toEqual({ email: enterEmail });
  expect(validateResetPassword(empty)).toEqual({
    email: enterEmail,
    code: enterCode,
    new_password: tooShort,
  });
});

test.each(['sara', 'sara@', '@example.com', 'sara@example', 'sara @example.com', 'a@b@c.com'])(
  '%s is not an email',
  (value) => {
    expect(validateEmail({ email: value }).email).toBe('Enter an email like name@example.com');
  },
);

test.each([
  [1, undefined],
  [100, undefined],
  [101, 'Use 100 characters or fewer'],
])('a name of %i characters', (length, error) => {
  const values = { name: 'é'.repeat(length), email, password: good };
  expect(validateCreateAccount(values).name).toBe(error);
});

test.each([
  [7, 'Use at least 8 characters'],
  [8, undefined],
  [128, undefined],
  [129, 'Use 128 characters or fewer'],
])('a new password of %i characters', (length, error) => {
  const chosen = 'x'.repeat(length);
  expect(validateCreateAccount({ name: 'Sara', email, password: chosen }).password).toBe(error);
  expect(validateResetPassword({ email, code, new_password: chosen }).new_password).toBe(error);
});

test('an emoji counts as one character, as in the backend', () => {
  const chosen = '🙂'.repeat(7);
  expect(validateResetPassword({ email, code, new_password: chosen }).new_password).toBeDefined();
});

test.each([
  ['123', 'Enter the code from the email'],
  ['1234', undefined],
  ['1234567890', undefined],
  ['12345678901', 'Enter the code from the email'],
  ['12a456', 'The code has only numbers'],
])('the code %s', (value, error) => {
  expect(validateVerifyEmail({ email, code: value }).code).toBe(error);
});
