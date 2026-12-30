import { ApiError } from '@minirag/api-client';
import type { FileItem } from '../types';
import { TOO_LARGE } from './rules';

const UNREADABLE = "This file can't be read. It may be damaged";

/** The same file would fail again, so these have no "try again". The codes come from the backend. */
const LASTING: Record<string, string> = {
  file_has_no_text: 'No text found. Try a version with selectable text',
  file_not_utf8: 'Save this text as UTF-8, then add it again',
  file_size_exceeded: TOO_LARGE,
  file_type_not_supported: 'Only PDF and plain text files work',
  Processing_failed: UNREADABLE,
};

type Failure = Pick<FileItem, 'state' | 'info' | 'canRetry'>;

/** For a file that the backend had already given up on. */
export const storedFailure = (signal: string | null): Failure => ({
  state: 'failed',
  info: LASTING[signal ?? ''] ?? UNREADABLE,
  canRetry: false,
});

export const unfinished: Failure = {
  state: 'failed',
  info: 'Not finished. Press to try again',
  canRetry: true,
};

/** For a request that has just failed. */
export function failureOf(error: unknown): Failure {
  const known = error instanceof ApiError ? error : undefined;
  // nginx answers 413 for a very large file, before the backend sees it.
  const lasting = LASTING[known?.signal ?? ''] ?? (known?.status === 413 ? TOO_LARGE : undefined);
  if (lasting) return { state: 'failed', info: lasting, canRetry: false };

  const reason = known?.status === 0 ? "Can't reach the server" : 'Something went wrong';
  return { state: 'failed', info: `${reason}. Press to try again`, canRetry: true };
}
