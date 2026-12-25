'use client';

import { useEffect } from 'react';
import { Brand, Button } from '@minirag/ui';

/** Shown when a page cannot be made, for example while the API is stopped. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <div className="grid w-full max-w-[420px] justify-items-start gap-4 rounded-window bg-panel p-8 shadow-lift">
        <Brand name="mini-RAG" />
        <h1 className="mt-2 font-display text-[27px] leading-tight font-[640] tracking-[-0.018em]">
          Something went wrong
        </h1>
        <p className="text-soft">We could not open this page. Try again in a moment.</p>
        <Button onPress={() => retry()}>Try again</Button>
      </div>
    </main>
  );
}
