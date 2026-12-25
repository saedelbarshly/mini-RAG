'use client';

import { TextField, TextLink } from '@minirag/ui';
import { createAccount } from '../api/account';
import { rememberEmail } from '../model/pendingEmail';
import { useAuthForm } from '../model/useAuthForm';
import { validateCreateAccount, type CreateAccountValues } from '../model/validation';
import { AuthForm } from './AuthForm';

/** `onCreated` opens the screen for the code that was emailed. */
export function CreateAccountForm({ onCreated }: { onCreated: () => void }) {
  const form = useAuthForm<CreateAccountValues>({
    validate: validateCreateAccount,
    send: async (values) => {
      await createAccount(values);
      rememberEmail(values.email);
      onCreated();
    },
    explain: ({ status }) =>
      status === 409 ? { errors: { email: 'This email already has an account' } } : undefined,
  });

  return (
    <AuthForm
      heading="Create your account"
      action="Create account"
      pendingAction="Creating your account"
      form={form}
      footer={
        <p className="text-soft">
          Already have an account? <TextLink href="/sign-in">Sign in</TextLink>
        </p>
      }
    >
      <TextField name="name" label="Name" autoComplete="name" error={form.errors.name} />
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
        autoComplete="new-password"
        hint="At least 8 characters"
        error={form.errors.password}
      />
    </AuthForm>
  );
}
