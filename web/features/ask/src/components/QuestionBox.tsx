'use client';

import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from 'react-aria-components';
import { Icon } from '@minirag/ui';

export interface QuestionBoxProps {
  /** Returns whether the question was taken. If not, it stays in the box. */
  onAsk: (question: string) => boolean;
  /** The button for adding files, which belongs to another feature. */
  addFiles: ReactNode;
}

/** Enter sends, Shift and Enter starts a new line. */
export function QuestionBox({ onAsk, addFiles }: QuestionBoxProps) {
  const [text, setText] = useState('');

  const send = (event: FormEvent) => {
    event.preventDefault();
    const question = text.trim();
    if (question && onAsk(question)) setText('');
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send(event);
  };

  return (
    <div className="px-3 pb-3 md:px-[clamp(16px,4.5vw,64px)] md:pb-[22px]">
      <form
        onSubmit={send}
        className="mx-auto flex max-w-[672px] items-end gap-1 rounded-[20px] border border-line bg-raised p-2 shadow-lift focus-within:border-accent focus-within:shadow-[0_0_0_1px_var(--color-accent),var(--shadow-lift)]"
      >
        {addFiles}
        <textarea
          rows={1}
          dir="auto"
          aria-label="Your question"
          placeholder="Ask about your files"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          className="field-sizing-content max-h-[168px] min-w-0 flex-1 resize-none bg-transparent px-1.5 py-2 text-base leading-6 outline-0 placeholder:text-soft"
        />
        <Button
          type="submit"
          aria-label="Ask"
          className="grid size-10 flex-none place-items-center rounded-control bg-accent text-on-accent transition-colors data-hovered:bg-accent-hover"
        >
          <Icon name="up" />
        </Button>
      </form>
    </div>
  );
}
