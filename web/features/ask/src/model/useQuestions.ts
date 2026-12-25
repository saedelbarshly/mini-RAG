'use client';

import { useRef, useState } from 'react';
import { ApiError } from '@minirag/api-client';
import { askQuestion } from '../api/ask';
import type { Exchange } from '../types';

/** The questions of this visit and their answers. They are gone when the page is closed. */
export function useQuestions(projectId: number, onSessionEnded: () => void) {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const count = useRef(0);

  const change = (id: string, values: Partial<Exchange>) =>
    setExchanges((all) => all.map((item) => (item.id === id ? { ...item, ...values } : item)));

  async function send(id: string, question: string) {
    try {
      const text = await askQuestion(projectId, question);
      change(id, { answer: [{ id: `${id}-answer`, text }] });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return onSessionEnded();
      // Status 0 means there was no connection, and its message says so.
      const problem =
        error instanceof ApiError && error.status === 0 ? error.message : 'No answer came back.';
      change(id, { problem });
    }
  }

  const ask = (question: string) => {
    const id = `question-${++count.current}`;
    setExchanges((all) => [...all, { id, question }]);
    void send(id, question);
  };

  const retry = ({ id, question }: Exchange) => {
    change(id, { problem: undefined });
    void send(id, question);
  };

  return { exchanges, ask, retry };
}
