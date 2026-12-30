import type { Metadata } from 'next';
import { ForgotPassword } from '../forms';

export const metadata: Metadata = { title: 'Forgot your password' };

export default function ForgotPasswordPage() {
  return <ForgotPassword />;
}
