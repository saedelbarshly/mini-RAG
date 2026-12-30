import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { rememberEmail } from '../model/pendingEmail';
import { answer, EMAIL, field, press, refuse, sent, type } from '../testing/api';
import { ResetPasswordForm } from './ResetPasswordForm';

const chosen = 'second-pass-456';
afterEach(() => void vi.useRealTimers());

function open() {
  const onChanged = vi.fn();
  render(<ResetPasswordForm onChanged={onChanged} />);
  return onChanged;
}

test('changes the password', async () => {
  rememberEmail(EMAIL);
  const onChanged = open();
  type('Code', '012345');
  type('New password', chosen);
  answer(200);
  await press('Change password');
  expect(sent()).toEqual([
    ['reset-password', { email: EMAIL, code: '012345', new_password: chosen }],
  ]);
  expect(onChanged).toHaveBeenCalledTimes(1);
  expect(sessionStorage).toHaveLength(0);
});

test('a short password is not sent', async () => {
  rememberEmail(EMAIL);
  open();
  type('Code', '012345');
  type('New password', 'short');
  await press('Change password');
  expect(sent()).toEqual([]);
  expect(screen.getByText('Use at least 8 characters')).toBeDefined();
});

test('a wrong code keeps the new password', async () => {
  rememberEmail(EMAIL);
  const onChanged = open();
  type('Code', '000000');
  type('New password', chosen);
  refuse(400);
  await press('Change password');
  expect(screen.getByText('This code is wrong or has expired')).toBeDefined();
  expect(field('New password').value).toBe(chosen);
  expect(onChanged).not.toHaveBeenCalled();
});

test('another code is a password code, not an account code', async () => {
  vi.useFakeTimers();
  rememberEmail(EMAIL);
  open();
  await act(async () => void vi.advanceTimersByTime(60_000));
  answer(200);
  await press('Send another code');
  expect(sent()).toEqual([['forgot-password', { email: EMAIL }]]);
});

test('asks for the email on another device', () => {
  open();
  expect(field('Email')).toBeDefined();
});
