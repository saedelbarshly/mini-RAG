import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

/** Previews of the design system. For developing only, unless SHOW_DESIGN_PAGE is set. */
export default function DesignLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === 'production' && process.env.SHOW_DESIGN_PAGE !== 'true') notFound();
  return children;
}
