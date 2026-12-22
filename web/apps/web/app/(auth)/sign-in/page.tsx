import type { Metadata } from 'next';
import { SignIn } from '../forms';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignInPage() {
  return <SignIn />;
}
