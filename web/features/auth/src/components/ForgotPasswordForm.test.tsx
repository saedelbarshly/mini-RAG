import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { answer, EMAIL, press, sent, type } from '../testing/api';
import { ForgotPasswordForm } from './ForgotPasswordForm';

test('sends a code and remembers the email', async () => {
  const onSent = vi.fn();
  render(<ForgotPasswordForm onSent={onSent} />);
  type('Email', EMAIL);
  answer(200);
  await press('Send code');
  expect(sent()).toEqual([['forgot-password', { email: EMAIL }]]);
  expect(Object.values(sessionStorage)).toEqual([EMAIL]);
  expect(onSent).toHaveBeenCalledTimes(1);
});

test('an email that is not valid is not sent', async () => {
  render(<ForgotPasswordForm onSent={vi.fn()} />);
  type('Email', 'sara');
  await press('Send code');
  expect(sent()).toEqual([]);
  expect(screen.getByText('Enter an email like name@example.com')).toBeDefined();
});
