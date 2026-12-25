import { afterEach, expect, test, vi } from 'vitest';
import {
  createAccount,
  forgotPassword,
  resendCode,
  resetPassword,
  signIn,
  signOut,
  verifyEmail,
} from './account';

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal('fetch', fetchMock);
afterEach(() => fetchMock.mockReset());

const email = 'sara@example.com';
const secret = 'x'.repeat(8);
const user = { id: 1, user_uuid: 'u', name: 'Sara', email, is_verified: true };

/** Runs a call and returns the one request it sent. */
async function sentBy(call: () => Promise<unknown>, body: unknown = { message: 'ok' }) {
  fetchMock.mockResolvedValue(Response.json(body));
  const result = await call();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0]!;
  return { url, method: init?.method, body: init?.body, result };
}

test('signIn sends a form, and does not hand on the token', async () => {
  const answer = { access_token: 'abc', token_type: 'bearer', user };
  const sent = await sentBy(() => signIn({ email, password: secret }), answer);
  expect(sent).toMatchObject({ url: '/api/v1/user/login', method: 'POST', result: user });
  expect(Object.fromEntries(sent.body as URLSearchParams)).toEqual({
    username: email,
    password: secret,
  });
});

test('verifyEmail does not hand on the token either', async () => {
  const answer = { access_token: 'abc', token_type: 'bearer', user };
  const values = { email, code: '012345' };
  const sent = await sentBy(() => verifyEmail(values), answer);
  expect(sent).toMatchObject({ url: '/api/v1/user/verify-email', method: 'POST', result: user });
  expect(JSON.parse(sent.body as string)).toEqual(values);
});

test.each([
  ['register', createAccount, { name: 'Sara', email, password: secret }],
  ['resend-code', resendCode, { email }],
  ['forgot-password', forgotPassword, { email }],
  ['reset-password', resetPassword, { email, code: '012345', new_password: secret }],
] as const)('%s sends its fields as JSON', async (path, call, values) => {
  const sent = await sentBy(() => (call as (values: object) => Promise<unknown>)(values));
  expect(sent).toMatchObject({ url: `/api/v1/user/${path}`, method: 'POST' });
  expect(JSON.parse(sent.body as string)).toEqual(values);
});

test('signOut sends no body', async () => {
  const sent = await sentBy(signOut);
  expect(sent).toMatchObject({ url: '/api/v1/user/logout', method: 'POST', body: undefined });
});
