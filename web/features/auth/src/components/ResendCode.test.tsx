import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ApiError } from '@minirag/api-client';
import { EMAIL, field, press, type } from '../testing/api';
import { ResendCode } from './ResendCode';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const NAME = 'Send another code';
const ON_ITS_WAY = 'If this account needs a code, a new one is on its way';
const pass = (seconds: number) => act(async () => void vi.advanceTimersByTime(seconds * 1000));
const status = () => screen.getByRole('status').textContent;

function open(isWaiting: boolean, send = vi.fn(async () => {})) {
  render(
    <form>
      <input name="email" aria-label="Email" defaultValue={EMAIL} />
      <ResendCode send={send} startsWaiting={isWaiting} />
    </form>,
  );
  return send;
}

test('waits 60 seconds after the first code', async () => {
  const send = open(true);
  expect(screen.getByText('in 60 seconds')).toBeDefined();
  await pass(59);
  expect(screen.getByText('in 1 second')).toBeDefined();
  await press(NAME);
  expect(send).not.toHaveBeenCalled();
  expect(status()).toBe('You can ask for another code in 1 second');
  await pass(1);
  expect(screen.queryByText(/^in \d/)).toBeNull();
  await press(NAME);
  expect(send).toHaveBeenCalledExactlyOnceWith({ email: EMAIL });
});

test('says what happened, then waits again', async () => {
  const send = open(false);
  await press(NAME);
  expect(status()).toBe(ON_ITS_WAY);
  await press(NAME);
  expect(send).toHaveBeenCalledTimes(1);
  await pass(60);
  await press(NAME);
  expect(send).toHaveBeenCalledTimes(2);
});

test('the clock is right after the phone slept', async () => {
  open(true);
  vi.setSystemTime(Date.now() + 45_000);
  await pass(1);
  expect(screen.getByText('in 14 seconds')).toBeDefined();
});

test('keeps the focus, and screen readers do not hear every second', async () => {
  open(false);
  const button = screen.getByRole('button', { name: NAME });
  button.focus();
  await press(NAME);
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute('aria-disabled')).toBe('true');
  expect(screen.getByText('in 60 seconds').closest('[aria-hidden="true"]')).not.toBeNull();
});

test('needs an email first', async () => {
  const send = open(false);
  type('Email', 'sara');
  await press(NAME);
  expect(send).not.toHaveBeenCalled();
  expect(status()).toBe('Enter an email like name@example.com');
  expect(field('Email').value).toBe('sara');
});

test('after a failure it can be pressed again at once', async () => {
  const send = open(
    false,
    vi.fn().mockRejectedValueOnce(new ApiError('Too many requests.', 429)).mockResolvedValue(null),
  );
  await press(NAME);
  expect(status()).toBe('Too many requests.');
  await press(NAME);
  expect(send).toHaveBeenCalledTimes(2);
  expect(status()).toBe(ON_ITS_WAY);
});

test('a second press while sending does nothing', async () => {
  const send = open(
    false,
    vi.fn(() => new Promise<void>(() => {})),
  );
  await press(NAME);
  await press(NAME);
  expect(send).toHaveBeenCalledTimes(1);
});

test('does not submit the form it is in', async () => {
  const submitted = vi.fn((event: Event) => event.preventDefault());
  open(false);
  document.querySelector('form')!.addEventListener('submit', submitted);
  fireEvent.click(screen.getByRole('button', { name: NAME }));
  await pass(0);
  expect(submitted).not.toHaveBeenCalled();
});
