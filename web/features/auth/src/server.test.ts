// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import { ApiError } from '@minirag/api-client';
import { getCurrentUser, leaveIfSignedIn, requireUser } from './server';

const requestFromServer = vi.hoisted(() => vi.fn());
vi.mock('@minirag/api-client/server', () => ({ requestFromServer }));
afterEach(() => requestFromServer.mockReset());

const user = { id: 1, user_uuid: 'u', name: 'Sara', email: 'sara@example.com', is_verified: true };
const signedOut = new ApiError('Could not validate credentials.', 401);

/** Next.js redirects by throwing an error that holds the address. */
const redirectOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'no redirect',
    (error: { digest?: string }) => error.digest?.split(';')[2],
  );

test('returns the signed-in user', async () => {
  requestFromServer.mockResolvedValue(user);
  expect(await getCurrentUser()).toEqual(user);
  expect(await requireUser('/')).toEqual(user);
  expect(requestFromServer).toHaveBeenCalledWith('/user/profile');
});

test('a visitor without a session is null', async () => {
  requestFromServer.mockRejectedValue(signedOut);
  expect(await getCurrentUser()).toBeNull();
});

test.each([0, 500, 502])(
  'a failure with status %i is not the same as signed out',
  async (status) => {
    const error = new ApiError('No answer', status);
    requestFromServer.mockRejectedValue(error);
    await expect(getCurrentUser()).rejects.toBe(error);
    await expect(requireUser('/')).rejects.toBe(error);
  },
);

test('visitors go to sign in, and the address says where to come back to', async () => {
  requestFromServer.mockRejectedValue(signedOut);
  expect(await redirectOf(requireUser('/no-files'))).toBe('/sign-in?next=%2Fno-files');
  expect(await redirectOf(requireUser('/?file=12&page=6'))).toBe(
    '/sign-in?next=%2F%3Ffile%3D12%26page%3D6',
  );
  expect(await redirectOf(requireUser('/'))).toBe('/sign-in');
});

test('someone who is signed in does not see the sign-in form', async () => {
  requestFromServer.mockResolvedValue(user);
  expect(await redirectOf(leaveIfSignedIn('/no-files'))).toBe('/no-files');
});

test.each([401, 0, 500])('the form is still shown with status %i', async (status) => {
  requestFromServer.mockRejectedValue(new ApiError('No answer', status));
  expect(await redirectOf(leaveIfSignedIn('/'))).toBe('no redirect');
});
