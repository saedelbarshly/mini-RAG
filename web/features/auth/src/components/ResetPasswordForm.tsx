'use client';

import { TextField, TextLink } from '@minirag/ui';
import { forgotPassword, resetPassword } from '../api/account';
import { forgetEmail, usePendingEmail } from '../model/pendingEmail';
import { useAuthForm } from '../model/useAuthForm';
import { validateResetPassword, WRONG_CODE, type ResetPasswordValues } from '../model/validation';
import { AuthForm, CodeField, EmailField } from './AuthForm';
import { ResendCode } from './ResendCode';

/** The user signs in again afterwards, on every device. */
export function ResetPasswordForm({ onChanged }: { onChanged: () => void }) {
  const email = usePendingEmail();
  const form = useAuthForm<ResetPasswordValues>({
    validate: validateResetPassword,
    send: async (values) => {
      await resetPassword(values);
      forgetEmail();
      onChanged();
    },
    explain: ({ status }) => (status === 400 ? { errors: { code: WRONG_CODE } } : undefined),
  });

  return (
    <AuthForm
      heading="Set a new password"
      intro={
        <p className="text-soft">
          {email ? (
            <>
              If <b className="font-semibold break-words text-ink">{email}</b> has an account, a
              code is on its way
            </>
          ) : (
            'Enter your email and the code we sent you'
          )}
        </p>
      }
      action="Change password"
      pendingAction="Changing the password"
      form={form}
      footer={
        <div className="grid gap-1.5 text-soft">
          <ResendCode key={email} send={forgotPassword} startsWaiting={email !== null} />
          <p>
            Remember it? <TextLink href="/sign-in">Sign in</TextLink>
          </p>
        </div>
      }
    >
      <EmailField known={email} error={form.errors.email} />
      <CodeField error={form.errors.code} />
      <TextField
        name="new_password"
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters"
        error={form.errors.new_password}
      />
    </AuthForm>
  );
}
