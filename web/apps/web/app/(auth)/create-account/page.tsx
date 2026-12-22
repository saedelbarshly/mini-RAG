import type { Metadata } from 'next';
import { CreateAccount } from '../forms';

export const metadata: Metadata = { title: 'Create account' };

export default function CreateAccountPage() {
  return <CreateAccount />;
}
