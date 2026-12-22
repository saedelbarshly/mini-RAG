'use client';

import { useRouter } from 'next/navigation';
import { CreateAccountForm, SignInForm } from '@minirag/auth';

/** The design only: the buttons go to the next screen without checking or sending anything. */
export function SignIn() {
  const router = useRouter();
  return <SignInForm onSubmit={() => router.push('/')} />;
}

export function CreateAccount() {
  const router = useRouter();
  return <CreateAccountForm onSubmit={() => router.push('/no-files')} />;
}
