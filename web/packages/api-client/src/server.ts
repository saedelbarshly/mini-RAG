import { cookies } from 'next/headers';
import { API_PATH, send } from './response';

/** The same name as in src/helpers/session_cookie.py. */
const SESSION_COOKIE = 'session';

/** Calls the API while rendering on the server, as the visitor who opened the page. */
export async function requestFromServer<T>(path: string): Promise<T> {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  const api = process.env.API_URL ?? 'http://localhost:8000';
  return send<T>(api + API_PATH + path, {
    headers: session ? { Cookie: `${SESSION_COOKIE}=${session}` } : undefined,
    cache: 'no-store',
  });
}
