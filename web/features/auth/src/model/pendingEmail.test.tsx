import { cleanup, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, test } from 'vitest';
import { forgetEmail, rememberEmail, usePendingEmail } from './pendingEmail';

const EMAIL = 'sara@example.com';
const read = () => renderHook(usePendingEmail).result.current;

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

test('there is no email at first', () => {
  expect(read()).toBeNull();
});

test('the next screen gets the email, also after a reload', () => {
  rememberEmail(EMAIL);
  expect(read()).toBe(EMAIL);
  expect(Object.values(sessionStorage)).toEqual([EMAIL]);
});

test('it is gone after forgetting it', () => {
  rememberEmail(EMAIL);
  forgetEmail();
  expect(read()).toBeNull();
});

test('the server never has it, so the first HTML is the same for everyone', () => {
  rememberEmail(EMAIL);
  const Screen = () => <p>{usePendingEmail() ?? 'none'}</p>;
  expect(renderToString(<Screen />)).toBe('<p>none</p>');
});
