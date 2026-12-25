import type { Metadata } from 'next';
import { safeReturnPath } from '@minirag/auth';
import { leaveIfSignedIn } from '@minirag/auth/server';
import { SignIn } from '../forms';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const { next, reset } = await searchParams;
  const returnTo = safeReturnPath(next);
  await leaveIfSignedIn(returnTo);

  return (
    <SignIn
      returnTo={returnTo}
      notice={reset === 'done' ? 'Password changed. Sign in with the new password.' : undefined}
    />
  );
}
