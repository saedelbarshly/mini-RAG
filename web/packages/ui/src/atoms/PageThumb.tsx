import { cx } from '../cx';
import { hueClass, type Hue } from '../hues';

export interface PageThumbProps {
  hue: Hue;
  state?: 'ready' | 'reading' | 'failed';
}

/** Decorative. Say the state in words next to it. */
export function PageThumb({ hue, state = 'ready' }: PageThumbProps) {
  return (
    <span aria-hidden="true" data-state={state} className={cx('page-thumb', hueClass[hue])}>
      {state === 'reading' && <span className="page-thumb-scan" />}
    </span>
  );
}
