import { useSyncExternalStore } from 'react';

/**
 * The email that waits for a code. It is kept in this tab, never in the address:
 * addresses are saved in the browser history and in the server's log.
 */
const KEY = 'pending-email';

/** It changes only when a screen is about to be left, so an open screen keeps what it read. */
const subscribe = () => () => {};

export function rememberEmail(email: string): void {
  sessionStorage.setItem(KEY, email);
}

export function forgetEmail(): void {
  sessionStorage.removeItem(KEY);
}

/** Null when there is none, for example on another device. */
export function usePendingEmail(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem(KEY),
    () => null,
  );
}
