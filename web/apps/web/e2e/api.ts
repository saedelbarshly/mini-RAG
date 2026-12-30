/**
 * Stands in for FastAPI in the browser tests, so they run without a backend.
 * It answers the endpoints that the website uses with the same statuses and
 * texts, keeps users and files in memory, and does not check the fields, because
 * the forms do that first. It never reads a file: "blank.txt" has no text, and
 * every other file works.
 */
import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import type { Schemas } from '@minirag/api-client';
import type { StoredFile, StoredFiles } from '@minirag/files';

/** Every email would have this code. */
export const CODE = '123456';

type User = Schemas['UserResponse'];
interface Account {
  user: User;
  password: string;
  /** What the code in the last email is for. It works once. */
  code?: 'verify' | 'reset';
  files: StoredFile[];
}
interface Answer {
  status: number;
  body:
    | User
    | Schemas['MessageResponse']
    | Schemas['RegisterResponse']
    | Schemas['TokenResponse']
    | StoredFiles
    // The file and question endpoints, which have no types.
    | Record<string, string | number | null | undefined>;
  /** A new session, or an empty text to clear the cookie. */
  session?: string;
}

const accounts = new Map<string, Account>();
const sessions = new Map<string, Account>();

class Refused extends Error {
  status: number;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
  }
}

const message = (text: string): Answer => ({ status: 200, body: { message: text } });
const find = (email: string) => accounts.get(email.trim().toLowerCase());

function signIn(account: Account): Answer {
  const session = randomUUID();
  sessions.set(session, account);
  const body = { access_token: session, token_type: 'bearer', user: account.user };
  return { status: 200, body, session };
}

/** Ends the sessions on every device. */
function endSessions(account: Account) {
  for (const [session, owner] of sessions) if (owner === account) sessions.delete(session);
}

function takeCode(email: string, code: string, purpose: Account['code']): Account {
  const account = find(email);
  if (!account || account.code !== purpose || code !== CODE) {
    throw new Refused(400, 'Invalid or expired code.');
  }
  account.code = undefined;
  return account;
}

function current(request: IncomingMessage): Account {
  const session = /(?:^|; )session=([^;]*)/.exec(request.headers.cookie ?? '')?.[1];
  const account = sessions.get(session ?? '');
  if (!account) throw new Refused(401, 'Could not validate credentials.');
  return account;
}

function fileIn(body: string, request: IncomingMessage): StoredFile {
  const { file_id } = JSON.parse(body) as { file_id: string };
  const file = current(request).files.find(({ id }) => id === file_id);
  if (!file) throw new Refused(404, 'Not Found');
  return file;
}

type Endpoint = (body: string, request: IncomingMessage) => Answer;

const endpoints: Record<string, Endpoint> = {
  'POST register': (body) => {
    const { name, email, password } = JSON.parse(body) as Schemas['RegisterRequest'];
    if (find(email)) throw new Refused(409, 'An account with this email already exists.');
    const address = email.trim().toLowerCase();
    const id = accounts.size + 1;
    const user = { id, user_uuid: randomUUID(), name, email: address, is_verified: false };
    accounts.set(address, { user, password, code: 'verify', files: [] });
    const text = 'Account created. Enter the code sent to your email.';
    return { status: 201, body: { message: text, user } };
  },
  'POST verify-email': (body) => {
    const { email, code } = JSON.parse(body) as Schemas['VerifyEmailRequest'];
    const account = takeCode(email, code, 'verify');
    account.user.is_verified = true;
    return signIn(account);
  },
  'POST resend-code': (body) => {
    const account = find((JSON.parse(body) as Schemas['EmailRequest']).email);
    if (account && !account.user.is_verified) account.code = 'verify';
    return message('If this account needs verification, a code has been sent.');
  },
  'POST login': (body) => {
    const form = new URLSearchParams(body);
    const account = find(form.get('username') ?? '');
    if (!account || account.password !== form.get('password')) {
      throw new Refused(401, 'Invalid email or password.');
    }
    if (!account.user.is_verified) throw new Refused(403, 'Verify your email before signing in.');
    return signIn(account);
  },
  'POST logout': (_, request) => {
    endSessions(current(request));
    return { ...message('Signed out.'), session: '' };
  },
  'POST forgot-password': (body) => {
    const account = find((JSON.parse(body) as Schemas['EmailRequest']).email);
    if (account) account.code = 'reset';
    return message('If an account exists for this email, a code has been sent.');
  },
  'POST reset-password': (body) => {
    const { email, code, new_password } = JSON.parse(body) as Schemas['ResetPasswordRequest'];
    const account = takeCode(email, code, 'reset');
    account.password = new_password;
    account.user.is_verified = true;
    endSessions(account);
    return message('Password changed. Sign in with the new password.');
  },
  'GET profile': (_, request) => ({ status: 200, body: current(request).user }),
  'GET data/files': (_, request) => {
    const { user, files } = current(request);
    return { status: 200, body: { project_id: user.id, files } };
  },
  'POST data/upload': (body, request) => {
    const { files } = current(request);
    const id = String(files.length + 1);
    const name = /filename="([^"]*)"/.exec(body)?.[1] ?? '';
    files.push({ id, name, size: 2048, status: 'uploaded', error: null });
    return { status: 200, body: { signal: 'file_upload_success', file_id: id } };
  },
  'POST data/process': (body, request) => {
    const file = fileIn(body, request);
    if (file.name === 'blank.txt') {
      Object.assign(file, { status: 'failed', error: 'file_has_no_text' });
      return { status: 400, body: { signal: 'file_has_no_text' } };
    }
    file.status = 'read';
    return { status: 200, body: { signal: 'Processing_success', inserted_chunks: 1 } };
  },
  'POST nlp/index/push': (body, request) => {
    fileIn(body, request).status = 'ready';
    return { status: 200, body: { inserted_item_count: 1, total_item_count: 1, next_page: null } };
  },
  'POST nlp/index/answer': (body, request) => {
    current(request);
    const { text } = JSON.parse(body) as { text: string };
    return { status: 200, body: { answer: `The answer to: ${text}` } };
  },
};

export const api = createServer(async (request, response) => {
  let body = '';
  for await (const chunk of request) body += chunk;

  const json = { 'content-type': 'application/json' };
  try {
    // Without the project number at the end: it is always the user's own.
    const name = request.url?.replace(/^\/api\/v1\/(user\/)?/, '').replace(/\/\d+$/, '');
    const endpoint = endpoints[`${request.method} ${name}`];
    if (!endpoint) throw new Refused(404, 'Not Found');
    const answer = endpoint(body, request);
    if (answer.session !== undefined) {
      const age = answer.session ? 3600 : 0;
      const cookie = `session=${answer.session}; HttpOnly; Max-Age=${age}; Path=/; SameSite=lax`;
      response.setHeader('set-cookie', cookie);
    }
    response.writeHead(answer.status, json).end(JSON.stringify(answer.body));
  } catch (error) {
    if (!(error instanceof Refused)) console.error(error);
    const { status, message: detail } =
      error instanceof Refused ? error : new Refused(500, 'Internal Server Error');
    response.writeHead(status, json).end(JSON.stringify({ detail }));
  }
});
