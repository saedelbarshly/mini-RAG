import { redirect } from 'next/navigation';
import { cache } from 'react';
import { ApiError } from '@minirag/api-client';
import { requestFromServer } from '@minirag/api-client/server';
import type { User } from './api/account';

export type { User };

/**
 * The signed-in user, or null for a visitor. Any other failure is thrown, so a
 * stopped API does not look like being signed out. Asks the API once for each page.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  try {
    return await requestFromServer<User>('/user/profile');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

/** For pages that need a user. Visitors sign in first, then come back to `returnTo`. */
export async function requireUser(returnTo: string): Promise<User> {
  const user = await getCurrentUser();
  if (user) return user;
  redirect(returnTo === '/' ? '/sign-in' : `/sign-in?next=${encodeURIComponent(returnTo)}`);
}

/** For the sign-in pages. When the API does not answer, the form is still shown. */
export async function leaveIfSignedIn(to: string): Promise<void> {
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect(to);
}
