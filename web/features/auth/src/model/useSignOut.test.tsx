import { act, renderHook } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { answer, api, refuse } from '../testing/api';
import { useSignOut } from './useSignOut';

function open() {
  const onSignedOut = vi.fn();
  const { result } = renderHook(() => useSignOut(onSignedOut));
  return { onSignedOut, result, signOut: () => act(() => result.current.signOut()) };
}

test('signs out, then opens the next screen', async () => {
  const { onSignedOut, signOut } = open();
  answer(200);
  await signOut();
  expect(api.mock.calls[0]?.[0]).toBe('/api/v1/user/logout');
  expect(onSignedOut).toHaveBeenCalledTimes(1);
});

test('a session that has already ended counts as signed out', async () => {
  const { onSignedOut, signOut } = open();
  refuse(401);
  await signOut();
  expect(onSignedOut).toHaveBeenCalledTimes(1);
});

test('without a connection it says the user is still signed in, and can be tried again', async () => {
  const { onSignedOut, result, signOut } = open();
  api.mockRejectedValueOnce(new TypeError('Failed to fetch'));
  await signOut();
  expect(onSignedOut).not.toHaveBeenCalled();
  expect(result.current.problem).toBe(
    "You are still signed in. Can't reach the server. Check your connection and try again.",
  );
  answer(200);
  await signOut();
  expect(onSignedOut).toHaveBeenCalledTimes(1);
  expect(result.current.problem).toBeUndefined();
});

test('a second press sends nothing', async () => {
  const { result } = open();
  api.mockReturnValue(new Promise(() => {}));
  act(() => void result.current.signOut());
  act(() => void result.current.signOut());
  expect(api).toHaveBeenCalledTimes(1);
});
