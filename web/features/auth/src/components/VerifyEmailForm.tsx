'use client';

import { TextLink } from '@minirag/ui';
import { resendCode, verifyEmail } from '../api/account';
import { forgetEmail, usePendingEmail } from '../model/pendingEmail';
import { useAuthForm } from '../model/useAuthForm';
import { validateVerifyEmail, WRONG_CODE, type VerifyEmailValues } from '../model/validation';
import { AuthForm, CodeField, EmailField } from './AuthForm';
import { ResendCode } from './ResendCode';

/** The right code also signs the user in. */
export function VerifyEmailForm({ onVerified }: { onVerified: () => void }) {
  const email = usePendingEmail();
  const form = useAuthForm<VerifyEmailValues>({
    validate: validateVerifyEmail,
    send: async (values) => {
      await verifyEmail(values);
      forgetEmail();
      onVerified();
    },
    explain: ({ status }) => (status === 400 ? { errors: { code: WRONG_CODE } } : undefined),
  });

  return (
    <AuthForm
      heading="Check your email"
      intro={
        <p className="text-soft">
          {email ? (
            <>
              We sent a code to <b className="font-semibold break-words text-ink">{email}</b>
            </>
          ) : (
            'Enter your email and the code we sent you'
          )}
        </p>
      }
      action="Continue"
      pendingAction="Checking the code"
      form={form}
      footer={
        <div className="grid gap-1.5 text-soft">
          <ResendCode key={email} send={resendCode} startsWaiting={email !== null} />
          <p>
            Wrong email? <TextLink href="/create-account">Create the account again</TextLink>
          </p>
        </div>
      }
    >
      <EmailField known={email} error={form.errors.email} />
      <CodeField error={form.errors.code} />
    </AuthForm>
  );
}
