import { createServer, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { ApiError } from './index';
import { requestFromServer } from './server';

const visitor = vi.hoisted(() => ({ cookies: {} as Record<string, string> }));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name in visitor.cookies ? { name, value: visitor.cookies[name] } : undefined,
  }),
}));

let seen: { url?: string; headers: IncomingHttpHeaders };
const api = createServer((incoming, response) => {
  seen = { url: incoming.url, headers: incoming.headers };
  const isSignedIn = incoming.headers.cookie === 'session=good';
  response.writeHead(isSignedIn ? 200 : 401, { 'content-type': 'application/json' });
  response.end(isSignedIn ? '{"name":"Sara"}' : '{"detail":"Could not validate credentials."}');
});

beforeAll(async () => {
  await new Promise<void>((ready) => api.listen(0, '127.0.0.1', ready));
});
beforeEach(() => {
  vi.stubEnv('API_URL', `http://127.0.0.1:${(api.address() as AddressInfo).port}`);
  visitor.cookies = {};
});
afterAll(() => void api.close());

test('passes on the session cookie and no other', async () => {
  visitor.cookies = { mode: 'dark', session: 'good' };
  expect(await requestFromServer('/user/profile')).toEqual({ name: 'Sara' });
  expect(seen.url).toBe('/api/v1/user/profile');
  expect(seen.headers.cookie).toBe('session=good');
});

test('a visitor without a session gets the 401 from the API', async () => {
  visitor.cookies = { mode: 'dark' };
  const error = await requestFromServer('/user/profile').catch((error: unknown) => error);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ status: 401 });
  expect(seen.headers.cookie).toBeUndefined();
});

test('a stopped API is not a 401', async () => {
  vi.stubEnv('API_URL', 'http://127.0.0.1:1');
  await expect(requestFromServer('/user/profile')).rejects.toMatchObject({ status: 0 });
});
