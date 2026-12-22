import type { ReactNode } from 'react';

export interface WelcomeLayoutProps {
  brand: ReactNode;
  headline: string;
  /** Decorative. Hidden on phones, where the form matters more. */
  picture?: ReactNode;
  children: ReactNode;
}

/** An introduction beside a form. */
export function WelcomeLayout({ brand, headline, picture, children }: WelcomeLayoutProps) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] md:grid-cols-[minmax(0,1fr)_minmax(400px,36%)] md:grid-rows-1 md:p-3">
      <header className="relative flex flex-col overflow-hidden px-5 pt-5 pb-6 md:px-[clamp(20px,4vw,60px)] md:pt-[26px]">
        {brand}
        <h1 className="mt-7 max-w-[13.5em] font-display text-[31px] leading-[1.12] font-[640] tracking-[-0.024em] text-balance md:mt-[clamp(28px,6.5vh,66px)] md:text-[clamp(34px,3.8vw,54px)]">
          {headline}
        </h1>
        {picture && (
          <div aria-hidden="true" className="relative mt-10 hidden min-h-[330px] flex-1 md:block">
            {picture}
          </div>
        )}
      </header>
      <main className="grid items-start justify-items-center rounded-t-3xl bg-panel px-5 py-8 shadow-lift md:items-center md:rounded-window md:p-8">
        <div className="w-full max-w-[340px]">{children}</div>
      </main>
    </div>
  );
}
