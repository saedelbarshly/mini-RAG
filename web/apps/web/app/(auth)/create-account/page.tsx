import type { Metadata } from 'next';
import { leaveIfSignedIn } from '@minirag/auth/server';
import { CreateAccount } from '../forms';

export const metadata: Metadata = { title: 'Create account' };

export default async function CreateAccountPage() {
  await leaveIfSignedIn('/');
  return <CreateAccount />;
}
