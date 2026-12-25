import type { Metadata } from 'next';
import { VerifyEmail } from '../forms';

export const metadata: Metadata = { title: 'Check your email' };

export default function VerifyEmailPage() {
  return <VerifyEmail />;
}
