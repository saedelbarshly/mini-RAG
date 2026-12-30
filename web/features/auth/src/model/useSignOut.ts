'use client';

import { useRef, useState } from 'react';
import { ApiError } from '@minirag/api-client';
import { signOut as endSession } from '../api/account';

/** `problem` is set when the session is still open, because the user should know. */
export function useSignOut(onSignedOut: () => void) {
  const [problem, setProblem] = useState<string>();
  const isSending = useRef(false);

  const signOut = async () => {
    if (isSending.current) return;
    isSending.current = true;
    setProblem(undefined);
    try {
      await endSession();
    } catch (error) {
      // A 401 means the session had already ended.
      if (!(error instanceof ApiError && error.status === 401)) {
        const reason = error instanceof ApiError ? error.message : 'Try again.';
        isSending.current = false;
        return setProblem(`You are still signed in. ${reason}`);
      }
    }
    onSignedOut();
  };

  return { signOut, problem };
}
