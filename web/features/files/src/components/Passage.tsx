'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Words on a page that an answer came from. Marked, and scrolled into view, while cited. */
export function Passage({ isCited, children }: { isCited: boolean; children: ReactNode }) {
  const mark = useRef<HTMLElement>(null);
  useEffect(() => {
    if (isCited) mark.current?.scrollIntoView({ block: 'nearest' });
  }, [isCited]);

  if (!isCited) return children;
  return (
    <mark
      ref={mark}
      className="animate-sweep rounded-[3px] bg-transparent bg-[linear-gradient(var(--color-mid),var(--color-mid))] bg-size-[100%_100%] bg-no-repeat box-decoration-clone py-0.5 text-inherit"
    >
      {children}
    </mark>
  );
}
