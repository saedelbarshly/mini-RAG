import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { MODE_COOKIE, parseMode } from '@minirag/ui';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'mini-RAG', template: '%s | mini-RAG' },
  description: 'Ask questions about your own files and see the page each answer came from.',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const mode = parseMode((await cookies()).get(MODE_COOKIE)?.value);

  // The toggle changes data-mode in the browser before React knows, hence suppressHydrationWarning.
  return (
    <html lang="en" data-mode={mode} suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
