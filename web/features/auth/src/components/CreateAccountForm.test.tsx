import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { answer, EMAIL, field, press, refuse, sent, type } from '../testing/api';
import { CreateAccountForm } from './CreateAccountForm';

const chosen = 'first-pass-123';

function open(name: string) {
  const onCreated = vi.fn();
  render(<CreateAccountForm onCreated={onCreated} />);
  type('Name', name);
  type('Email', EMAIL);
  type('Password', chosen);
  return onCreated;
}

test('creates the account and remembers the email for the next screen', async () => {
  const onCreated = open('Sara');
  answer(201);
  await press('Create account');
  expect(sent()).toEqual([['register', { name: 'Sara', email: EMAIL, password: chosen }]]);
  expect(Object.values(sessionStorage)).toEqual([EMAIL]);
  expect(onCreated).toHaveBeenCalledTimes(1);
});

test('a name of only spaces is refused', async () => {
  open('   ');
  await press('Create account');
  expect(sent()).toEqual([]);
  expect(screen.getByText('Enter your name')).toBeDefined();
});

test('an email that is taken is said under the email', async () => {
  const onCreated = open('Sara');
  refuse(409);
  await press('Create account');
  expect(screen.getByText('This email already has an account')).toBeDefined();
  expect(document.activeElement).toBe(field('Email'));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(onCreated).not.toHaveBeenCalled();
});
