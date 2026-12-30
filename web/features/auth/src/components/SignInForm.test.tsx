import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { answer, EMAIL, field, press, refuse, sent, type } from '../testing/api';
import { SignInForm } from './SignInForm';

const chosen = 'first-pass-123';

function open(props = {}) {
  const goTo = { onSignedIn: vi.fn(), onNeedsCode: vi.fn() };
  render(<SignInForm {...goTo} {...props} />);
  return goTo;
}

const fill = () => {
  type('Email', EMAIL);
  type('Password', chosen);
};

test('an empty form sends nothing and shows two errors', async () => {
  open();
  await press('Sign in');
  expect(sent()).toEqual([]);
  expect(screen.getByText('Enter your email')).toBeDefined();
  expect(screen.getByText('Enter your password')).toBeDefined();
});

test('signs in', async () => {
  const { onSignedIn } = open();
  fill();
  answer(200, { user: {} });
  await press('Sign in');
  expect(sent()).toEqual([['login', { username: EMAIL, password: chosen }]]);
  expect(onSignedIn).toHaveBeenCalledTimes(1);
});

test('wrong details keep the email', async () => {
  const { onSignedIn } = open();
  fill();
  refuse(401);
  await press('Sign in');
  expect(screen.getByRole('alert').textContent).toBe('Email or password is incorrect');
  expect(field('Email').value).toBe(EMAIL);
  expect(onSignedIn).not.toHaveBeenCalled();
});

test('too many tries shows what the server says', async () => {
  open();
  fill();
  refuse(429, 'Too many requests. Wait a minute and try again.');
  await press('Sign in');
  expect(screen.getByRole('alert').textContent).toBe(
    'Too many requests. Wait a minute and try again.',
  );
});

test.each([200, 429])(
  'an unverified email gets a new code (%i) and goes to the code screen',
  async (resendStatus) => {
    const { onSignedIn, onNeedsCode } = open();
    fill();
    refuse(403);
    answer(resendStatus);
    await press('Sign in');
    expect(sent()[1]).toEqual(['resend-code', { email: EMAIL }]);
    expect(Object.values(sessionStorage)).toEqual([EMAIL]);
    expect(onNeedsCode).toHaveBeenCalledTimes(1);
    expect(onSignedIn).not.toHaveBeenCalled();
  },
);

test('can start with a message', () => {
  open({ notice: 'Password changed. Sign in with the new password.' });
  expect(screen.getByRole('status').textContent).toContain('Password changed.');
});
