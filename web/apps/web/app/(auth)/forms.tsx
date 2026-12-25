'use client';

import { useRouter } from 'next/navigation';
import {
  CreateAccountForm,
  ForgotPasswordForm,
  ResetPasswordForm,
  SignInForm,
  VerifyEmailForm,
} from '@minirag/auth';

/** Where each form goes next. */

/** Loads the page from the start, so nothing from the previous user stays in memory. */
const enter = (path: string) => window.location.replace(path);

export function SignIn({ returnTo, notice }: { returnTo: string; notice?: string }) {
  const router = useRouter();
  return (
    <SignInForm
      notice={notice}
      onSignedIn={() => enter(returnTo)}
      onNeedsCode={() => router.push('/verify-email')}
    />
  );
}

export function CreateAccount() {
  const router = useRouter();
  return <CreateAccountForm onCreated={() => router.push('/verify-email')} />;
}

export function VerifyEmail() {
  return <VerifyEmailForm onVerified={() => enter('/')} />;
}

export function ForgotPassword() {
  const router = useRouter();
  return <ForgotPasswordForm onSent={() => router.push('/reset-password')} />;
}

export function ResetPassword() {
  return <ResetPasswordForm onChanged={() => enter('/sign-in?reset=done')} />;
}
