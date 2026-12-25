import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { rememberEmail } from '../model/pendingEmail';
import { answer, EMAIL, field, press, refuse, sent, type } from '../testing/api';
import { VerifyEmailForm } from './VerifyEmailForm';

function open() {
  const onVerified = vi.fn();
  render(<VerifyEmailForm onVerified={onVerified} />);
  return onVerified;
}

test('says where the code went, and signs in with it', async () => {
  rememberEmail(EMAIL);
  const onVerified = open();
  expect(screen.getByText(EMAIL)).toBeDefined();
  expect(screen.queryByLabelText('Email')).toBeNull();
  type('Code', ' 012 345');
  answer(200, { user: {} });
  await press('Continue');
  expect(sent()).toEqual([['verify-email', { email: EMAIL, code: '012345' }]]);
  expect(onVerified).toHaveBeenCalledTimes(1);
  expect(sessionStorage).toHaveLength(0);
});

test('asks for the email on another device', async () => {
  const onVerified = open();
  type('Email', EMAIL);
  type('Code', '012345');
  answer(200, { user: {} });
  await press('Continue');
  expect(sent()).toEqual([['verify-email', { email: EMAIL, code: '012345' }]]);
  expect(onVerified).toHaveBeenCalledTimes(1);
});

test('a wrong code is said under the code, and the email is kept', async () => {
  rememberEmail(EMAIL);
  const onVerified = open();
  type('Code', '000000');
  refuse(400);
  await press('Continue');
  expect(screen.getByText('This code is wrong or has expired')).toBeDefined();
  expect(document.activeElement).toBe(field('Code'));
  expect(Object.values(sessionStorage)).toEqual([EMAIL]);
  expect(onVerified).not.toHaveBeenCalled();
});

test('another code can be sent at once only when none was just sent', () => {
  open();
  expect(screen.queryByText('in 60 seconds')).toBeNull();
});

test('waits before another code when one was just sent', () => {
  rememberEmail(EMAIL);
  open();
  expect(screen.getByText('in 60 seconds')).toBeDefined();
});
