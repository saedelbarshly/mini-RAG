export type Mode = 'light' | 'dark';

/** Read on the server to set data-mode before the first paint. */
export const MODE_COOKIE = 'mode';

/** Undefined means the user has not chosen, so the system decides. */
export function parseMode(value: string | undefined): Mode | undefined {
  return value === 'light' || value === 'dark' ? value : undefined;
}
