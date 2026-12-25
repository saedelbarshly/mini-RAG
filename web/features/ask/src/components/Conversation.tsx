'use client';

import { useEffect, useRef } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Button, cx, hueClass, InlineMessage, PageThumb, type Hue } from '@minirag/ui';
import type { Citation, Claim, Exchange } from '../types';

export interface ConversationProps {
  exchanges: Exchange[];
  /** The sentence whose page is open. */
  activeClaimId?: string;
  /** The colours of the files being looked through. */
  lookingThrough: Hue[];
  /** For a sentence with a citation. */
  onOpen?: (claim: Claim) => void;
  /** For a question without an answer. */
  onRetry: (exchange: Exchange) => void;
}

function CitedSentence({
  text,
  citation,
  isActive,
  onOpen,
}: {
  text: string;
  citation: Citation;
  isActive: boolean;
  onOpen: () => void;
}) {
  const lastSpace = text.lastIndexOf(' ') + 1;
  return (
    <span
      className={cx(
        hueClass[citation.source.hue],
        'rounded-[5px] box-decoration-clone py-[3px] transition-colors duration-200',
        isActive && 'bg-tint shadow-[4px_0_0_var(--color-tint),-4px_0_0_var(--color-tint)]',
      )}
    >
      {text.slice(0, lastSpace)}
      {/* The citation never wraps away from the last word. */}
      <span className="whitespace-nowrap">
        {text.slice(lastSpace)}
        <AriaButton
          aria-label={`${citation.label}, open ${citation.source.fileName}`}
          aria-pressed={isActive}
          onPress={onOpen}
          className={cx(
            'mx-[5px] inline-block rounded-lg px-[9px] align-[1px] text-[13px] leading-6 font-semibold transition-colors',
            'data-hovered:bg-mid data-hovered:text-on-mid',
            isActive ? 'bg-mid text-on-mid' : 'bg-tint text-deep',
          )}
        >
          {citation.label}
        </AriaButton>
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
  const { exchanges, activeClaimId, lookingThrough, onOpen, onRetry } = props;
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
        {exchanges.map((exchange) => {
          const { id, question, answer, problem } = exchange;
          return (
            <article key={id}>
              {/* A question or an answer in Arabic reads from the right. */}
              <h2
                dir="auto"
                className="mb-3.5 font-display text-[22px] leading-[1.3] font-[620] tracking-[-0.014em] text-balance wrap-anywhere md:text-[25px]"
              >
                {question}
              </h2>
              {answer && (
                <p
                  dir="auto"
                  className="animate-arrive text-[16.5px] leading-[1.8] wrap-anywhere whitespace-pre-line"
                >
                  {answer.map((claim) =>
                    claim.citation ? (
                      <CitedSentence
                        key={claim.id}
                        text={claim.text}
                        citation={claim.citation}
                        isActive={claim.id === activeClaimId}
                        onOpen={() => onOpen?.(claim)}
                      />
                    ) : (
                      <span key={claim.id}>{claim.text}</span>
                    ),
                  )}
                </p>
              )}
              {problem && (
                <div className="grid justify-items-start gap-2">
                  <InlineMessage tone="error">{problem}</InlineMessage>
                  <Button quiet onPress={() => onRetry(exchange)}>
                    Try again
                  </Button>
                </div>
              )}
              {!answer && !problem && <Looking hues={lookingThrough} />}
            </article>
          );
        })}
        <div ref={end} />
      </div>
    </div>
  );
}
