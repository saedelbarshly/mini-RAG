'use client';

import { ApiError } from '@minirag/api-client';
import { InlineMessage, TextField, TextLink } from '@minirag/ui';
import { resendCode, signIn } from '../api/account';
import { rememberEmail } from '../model/pendingEmail';
import { useAuthForm } from '../model/useAuthForm';
import { validateSignIn, type SignInValues } from '../model/validation';
import { AuthForm } from './AuthForm';

export interface SignInFormProps {
  onSignedIn: () => void;
  /** The password is right, but the email is not verified yet. */
  onNeedsCode: () => void;
  /** Shown above the fields, for example after changing the password. */
  notice?: string;
}

export function SignInForm({ onSignedIn, onNeedsCode, notice }: SignInFormProps) {
  const form = useAuthForm<SignInValues>({
    validate: validateSignIn,
    send: async (values) => {
      try {
        await signIn(values);
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 403)) throw error;
        rememberEmail(values.email);
        // Signing in sends no code, and the first one has probably expired. If this
        // fails, the next screen has a button for it.
        await resendCode({ email: values.email }).catch(() => {});
        return onNeedsCode();
      }
      onSignedIn();
    },
    explain: ({ status }) =>
      status === 401 ? { message: 'Email or password is incorrect' } : undefined,
  });

  return (
    <AuthForm
      heading="Welcome back"
      intro={notice && <InlineMessage>{notice}</InlineMessage>}
      action="Sign in"
      pendingAction="Signing in"
      form={form}
      footer={
        <div className="grid gap-1.5 text-soft">
          <p>
            <TextLink href="/forgot-password">Forgot your password?</TextLink>
          </p>
          <p>
            New here? <TextLink href="/create-account">Create an account</TextLink>
          </p>
        </div>
      }
    >
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={form.errors.email}
      />
      <TextField
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        error={form.errors.password}
      />
    </AuthForm>
  );
}
