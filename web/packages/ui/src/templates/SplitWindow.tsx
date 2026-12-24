import type { ReactNode } from 'react';
import { cx } from '../cx';

export interface SplitWindowProps {
  /** The list on the left. Narrows to a rail on tablets and hides on phones. */
  side: ReactNode;
  sideLabel: string;
  /** Replaces the side list on phones. */
  bar: ReactNode;
  children: ReactNode;
  /** A second panel beside the main one. On phones it slides up over it. */
  panel?: ReactNode;
  /** 'beside' opens it only where there is room next to the main panel, so not on phones. */
  isPanelOpen?: boolean | 'beside';
}

export function SplitWindow(props: SplitWindowProps) {
  const { side, sideLabel, bar, children, panel, isPanelOpen = false } = props;
  return (
    <div className="grid h-dvh grid-rows-[auto_minmax(0,1fr)] overflow-hidden md:grid-cols-[76px_minmax(0,1fr)] md:grid-rows-1 md:py-3 md:pr-3 xl:grid-cols-[264px_minmax(0,1fr)]">
      <header className="flex items-center gap-2 px-4 py-2 md:hidden">{bar}</header>
      <aside
        aria-label={sideLabel}
        className="@container hidden min-h-0 flex-col px-2 pt-6 pb-3.5 md:flex xl:pr-3.5 xl:pl-5"
      >
        {side}
      </aside>
      <div
        className={cx(
          'grid min-h-0 overflow-hidden rounded-t-3xl bg-panel shadow-lift md:rounded-window',
          'md:transition-[grid-template-columns] md:duration-450 md:ease-[cubic-bezier(0.3,0.8,0.3,1)]',
          isPanelOpen
            ? 'md:grid-cols-[minmax(0,1fr)_minmax(0,46%)]'
            : 'md:grid-cols-[minmax(0,1fr)_minmax(0,0%)]',
        )}
      >
        <main className="flex min-h-0 min-w-0 flex-col">{children}</main>
        <div
          className={cx(
            'fixed inset-x-0 top-[13dvh] bottom-0 z-10 overflow-hidden rounded-t-3xl shadow-lift transition-[translate,visibility] duration-400',
            'md:static md:min-w-0 md:translate-y-0 md:rounded-none md:shadow-none',
            isPanelOpen === true ? 'visible translate-y-0' : 'invisible translate-y-full',
            isPanelOpen && 'md:visible',
          )}
        >
          {panel}
        </div>
      </div>
    </div>
  );
}
