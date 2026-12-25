'use client';

import { TextLink } from '@minirag/ui';
import { forgotPassword } from '../api/account';
import { rememberEmail } from '../model/pendingEmail';
import { useAuthForm } from '../model/useAuthForm';
import { validateEmail, type EmailValues } from '../model/validation';
import { AuthForm, EmailField } from './AuthForm';

/** `onSent` opens the next screen, whether or not the email has an account. */
export function ForgotPasswordForm({ onSent }: { onSent: () => void }) {
  const form = useAuthForm<EmailValues>({
    validate: validateEmail,
    send: async (values) => {
      await forgotPassword(values);
      rememberEmail(values.email);
      onSent();
    },
  });

  return (
    <AuthForm
      heading="Forgot your password?"
      intro={<p className="text-soft">We will email you a code to set a new one</p>}
      action="Send code"
      pendingAction="Sending the code"
      form={form}
      footer={
        <p className="text-soft">
          Remember it? <TextLink href="/sign-in">Sign in</TextLink>
        </p>
      }
    >
      <EmailField known={null} error={form.errors.email} />
    </AuthForm>
  );
}
