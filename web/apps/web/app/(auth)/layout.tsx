import type { ReactNode } from 'react';
import { AnswerPicture } from '@minirag/auth';
import { Brand, WelcomeLayout } from '@minirag/ui';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <WelcomeLayout
      brand={<Brand name="mini-RAG" />}
      headline="Answers from your own files, with the page to prove it"
      picture={<AnswerPicture />}
    >
      {children}
    </WelcomeLayout>
  );
}
