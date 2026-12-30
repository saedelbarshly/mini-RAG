import { request, type Schemas } from '@minirag/api-client';

export type User = Schemas['UserResponse'];

const post = <T>(path: string, json?: object) =>
  request<T>(`/user/${path}`, { method: 'POST', json });

// These two also set the session cookie. The answer has the token too, for scripts,
// and it stops here so no other code can keep it.

export async function signIn(values: { email: string; password: string }): Promise<User> {
  const { user } = await request<Schemas['TokenResponse']>('/user/login', {
    method: 'POST',
    form: { username: values.email, password: values.password },
  });
  return user;
}

export async function verifyEmail(values: Schemas['VerifyEmailRequest']): Promise<User> {
  return (await post<Schemas['TokenResponse']>('verify-email', values)).user;
}

export async function createAccount(values: Schemas['RegisterRequest']): Promise<void> {
  await post('register', values);
}

export async function resendCode(values: Schemas['EmailRequest']): Promise<void> {
  await post('resend-code', values);
}

export async function forgotPassword(values: Schemas['EmailRequest']): Promise<void> {
  await post('forgot-password', values);
}

export async function resetPassword(values: Schemas['ResetPasswordRequest']): Promise<void> {
  await post('reset-password', values);
}

/** On all the user's devices. */
export async function signOut(): Promise<void> {
  await post('logout');
}
