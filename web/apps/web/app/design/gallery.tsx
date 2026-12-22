'use client';

import type { ReactNode } from 'react';
import {
  Brand,
  Button,
  HUES,
  hueClass,
  IconButton,
  InlineMessage,
  PageThumb,
  TextField,
  TextLink,
  ThemeToggle,
} from '@minirag/ui';

const surfaces = [
  ['canvas', 'bg-canvas'],
  ['panel', 'bg-panel'],
  ['raised', 'bg-raised'],
  ['hover', 'bg-hover'],
  ['line', 'bg-line'],
  ['field', 'bg-field'],
  ['soft', 'bg-soft'],
  ['ink', 'bg-ink'],
  ['accent', 'bg-accent'],
  ['bad', 'bg-bad'],
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-4">
      <h2 className="font-display text-xl font-[640]">{title}</h2>
      {children}
    </section>
  );
}

function Everything({ mode }: { mode: 'light' | 'dark' }) {
  return (
    <div
      className="grid content-start gap-10 bg-panel p-8 text-ink"
      style={{ colorScheme: mode }}
      data-testid={mode}
    >
      <Section title="Colours">
        <ul className="grid grid-cols-5 gap-3">
          {surfaces.map(([name, background]) => (
            <li key={name} className="grid gap-1 text-[13px]">
              <span className={`h-12 rounded-control border border-line ${background}`} />
              {name}
            </li>
          ))}
        </ul>
        <ul className="grid grid-cols-2 gap-3">
          {HUES.map((hue) => (
            <li
              key={hue}
              className={`${hueClass[hue]} flex items-center gap-3 rounded-row bg-tint p-3`}
            >
              <span className="size-8 rounded-lg bg-mid" />
              <span className="font-semibold text-deep">{hue}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Type">
        <p className="font-display text-[34px] leading-tight font-[640] tracking-[-0.024em]">
          Answers from your own files
        </p>
        <p className="font-display text-[25px] leading-snug font-[620] tracking-[-0.014em]">
          Who pays if the boiler breaks down?
        </p>
        <p className="max-w-prose text-[16.5px] leading-[1.8]">
          Your landlord pays for the repair, as long as you report the fault in writing within 48
          hours.
        </p>
        <p className="text-[13px] text-soft">Reading page 9 of 22</p>
      </Section>

      <Section title="Actions">
        <div className="flex flex-wrap items-center gap-4">
          <Button>Choose files</Button>
          <Button isPending>Signing in</Button>
          <Button isDisabled>Not available</Button>
          <IconButton icon="plus" label="Add files" />
          <IconButton icon="sign-out" label="Sign out" />
          <TextLink href="/design">Create an account</TextLink>
        </div>
      </Section>

      <Section title="Fields and messages">
        <div className="grid max-w-sm gap-5">
          <TextField label="Email" type="email" />
          <TextField label="Password" type="password" hint="At least 8 characters" />
          <TextField label="Name" error="Enter your name" />
          <InlineMessage>Looking through your files</InlineMessage>
          {/* The component announces errors, so only one copy on the page is live. */}
          {mode === 'light' && (
            <InlineMessage tone="error">Email or password is incorrect</InlineMessage>
          )}
        </div>
      </Section>

      <Section title="Pages">
        <ul className="flex flex-wrap gap-6">
          {HUES.map((hue) => (
            <li key={hue}>
              <PageThumb hue={hue} />
            </li>
          ))}
          <li className="flex items-center gap-2 text-[13px]">
            <PageThumb hue="lilac" state="reading" /> Reading
          </li>
          <li className="flex items-center gap-2 text-[13px]">
            <PageThumb hue="sky" state="failed" /> Failed
          </li>
        </ul>
      </Section>
    </div>
  );
}

export function Gallery() {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr]">
      <header className="flex items-center justify-between px-8 py-3">
        <h1>
          <Brand name="mini-RAG design" />
        </h1>
        <div className="flex items-center gap-4">
          <ThemeToggle />
        </div>
      </header>
      <main className="grid lg:grid-cols-2">
        <Everything mode="light" />
        <Everything mode="dark" />
      </main>
    </div>
  );
}
