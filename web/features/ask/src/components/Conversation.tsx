'use client';

import { useEffect, useRef } from 'react';
import { Button } from 'react-aria-components';
import { cx, hueClass, PageThumb, type Hue } from '@minirag/ui';
import type { Claim, Exchange } from '../types';

export interface ConversationProps {
  exchanges: Exchange[];
  /** The sentence whose page is open. */
  activeClaimId?: string;
  /** The colours of the files being looked through. */
  lookingThrough: Hue[];
  onOpen: (claim: Claim) => void;
}

function Sentence({
  claim,
  isActive,
  onOpen,
}: {
  claim: Claim;
  isActive: boolean;
  onOpen: () => void;
}) {
  const lastSpace = claim.text.lastIndexOf(' ') + 1;
  return (
    <span
      className={cx(
        hueClass[claim.source.hue],
        'rounded-[5px] box-decoration-clone py-[3px] transition-colors duration-200',
        isActive && 'bg-tint shadow-[4px_0_0_var(--color-tint),-4px_0_0_var(--color-tint)]',
      )}
    >
      {claim.text.slice(0, lastSpace)}
      {/* The citation never wraps away from the last word. */}
      <span className="whitespace-nowrap">
        {claim.text.slice(lastSpace)}
        <Button
          aria-label={`${claim.label}, open ${claim.source.fileName}`}
          aria-pressed={isActive}
          onPress={onOpen}
          className={cx(
            'mx-[5px] inline-block rounded-lg px-[9px] align-[1px] text-[13px] leading-6 font-semibold transition-colors',
            'data-hovered:bg-mid data-hovered:text-on-mid',
            isActive ? 'bg-mid text-on-mid' : 'bg-tint text-deep',
          )}
        >
          {claim.label}
        </Button>
      </span>
    </span>
  );
}

function Looking({ hues }: { hues: Hue[] }) {
  return (
    <div role="status" className="flex items-center gap-4 text-soft">
      <span className="flex gap-1">
        {hues.map((hue, index) => (
          <PageThumb key={index} hue={hue} state="reading" />
        ))}
      </span>
      Looking through your files
    </div>
  );
}

export function Conversation(props: ConversationProps) {
  const { exchanges, activeClaimId, lookingThrough, onOpen } = props;
  const end = useRef<HTMLDivElement>(null);
  const count = exchanges.length;
  const first = useRef(count);
  useEffect(() => {
    if (count > first.current) end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [count, exchanges]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-[26px] pb-6 md:px-[clamp(24px,4.5vw,64px)] md:pt-10">
      <h1 className="sr-only">Questions about your files</h1>
      <div className="mx-auto grid max-w-[640px] gap-11">
        {exchanges.map(({ id, question, answer }) => (
          <article key={id}>
            <h2 className="mb-3.5 font-display text-[22px] leading-[1.3] font-[620] tracking-[-0.014em] text-balance md:text-[25px]">
              {question}
            </h2>
            {answer ? (
              <p className="animate-arrive text-[16.5px] leading-[1.8]">
                {answer.map((claim) => (
                  <Sentence
                    key={claim.id}
                    claim={claim}
                    isActive={claim.id === activeClaimId}
                    onOpen={() => onOpen(claim)}
                  />
                ))}
              </p>
            ) : (
              <Looking hues={lookingThrough} />
            )}
          </article>
        ))}
        <div ref={end} />
      </div>
    </div>
  );
}
