'use client';

import { useEffect, useRef, useState } from 'react';
import { ApiError } from '@minirag/api-client';
import { Button } from '@minirag/ui';
import { cleanValues, validateEmail, type EmailValues } from '../model/validation';

/** OTP_RESEND_SECONDS in the backend. Asking sooner is accepted there, but sends nothing. */
const WAIT_SECONDS = 60;

export interface ResendCodeProps {
  send: (values: EmailValues) => Promise<void>;
  /** A code was sent just before this screen opened. */
  startsWaiting: boolean;
}

const inSeconds = (count: number) => `in ${count} second${count === 1 ? '' : 's'}`;

/** Goes inside a form, and uses the email from it. */
export function ResendCode({ send, startsWaiting }: ResendCodeProps) {
  const [now, setNow] = useState(() => Date.now());
  // A moment, not a counter: browsers slow timers down while another tab or app is open.
  const [readyAt, setReadyAt] = useState(startsWaiting ? now + WAIT_SECONDS * 1000 : now);
  const [notice, setNotice] = useState('');
  const isSending = useRef(false);
  const left = Math.ceil((readyAt - now) / 1000);
  const isWaiting = left > 0;

  useEffect(() => {
    if (!isWaiting) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= readyAt) setNotice('');
    }, 1000);
    return () => clearInterval(timer);
  }, [isWaiting, readyAt]);

  const ask = async (form: HTMLFormElement | null) => {
    if (isSending.current) return;
    if (isWaiting) return setNotice(`You can ask for another code ${inSeconds(left)}`);
    if (!form) return;

    const email = String(new FormData(form).get('email') ?? '');
    const values = cleanValues({ email });
    const { email: error } = validateEmail(values);
    if (error) return setNotice(error);

    isSending.current = true;
    setNotice('Sending');
    try {
      await send(values);
      const time = Date.now();
      setNow(time);
      setReadyAt(time + WAIT_SECONDS * 1000);
      // The API never says whether the account exists, and neither do we.
      setNotice('If this account needs a code, a new one is on its way');
    } catch (error) {
      setNotice(error instanceof ApiError ? error.message : 'Something went wrong. Try again.');
    } finally {
      isSending.current = false;
    }
  };

  return (
    <div className="text-soft">
      <p>
        {/* Not really disabled, or it would lose the focus each time it is pressed. */}
        <Button
          quiet
          aria-disabled={isWaiting || undefined}
          onPress={({ target }) => ask(target.closest('form'))}
        >
          Send another code
        </Button>{' '}
        {isWaiting && <span aria-hidden="true">{inSeconds(left)}</span>}
      </p>
      <p role="status" className="text-sm">
        {notice}
      </p>
    </div>
  );
}
