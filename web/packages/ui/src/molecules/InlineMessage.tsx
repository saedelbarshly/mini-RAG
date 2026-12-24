import type { ReactNode } from 'react';
import { cx } from '../cx';

export interface InlineMessageProps {
  tone?: 'info' | 'error';
  children: ReactNode;
}

/** Errors are announced at once, other messages when the reader is idle. */
export function InlineMessage({ tone = 'info', children }: InlineMessageProps) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(
        'rounded-control border px-3.5 py-2.5 text-sm',
        tone === 'error' ? 'border-bad font-medium text-bad' : 'border-line text-soft',
      )}
    >
      {children}
    </p>
  );
}
