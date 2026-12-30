import { afterEach, expect, test, vi } from 'vitest';
import { ApiError, request } from './index';

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal('fetch', fetchMock);
afterEach(() => fetchMock.mockReset());

const answer = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(Response.json(body, { status }));

/** What the request throws. */
const failure = async () => {
  const error = await request('/user/profile').catch((error: unknown) => error);
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
};

test('returns the body', async () => {
  answer({ name: 'Sara' });
  expect(await request('/user/profile')).toEqual({ name: 'Sara' });
  expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/user/profile');
});

test('sends JSON', async () => {
  answer({});
  await request('/user/resend-code', { method: 'POST', json: { email: 'sara@example.com' } });
  const sent = new Request('http://test', fetchMock.mock.calls[0]?.[1]);
  expect(sent.method).toBe('POST');
  expect(sent.headers.get('content-type')).toBe('application/json');
  expect(await sent.json()).toEqual({ email: 'sara@example.com' });
});

test('sends a form', async () => {
  answer({});
  await request('/user/login', { method: 'POST', form: { username: 'sara+a@example.com' } });
  const sent = new Request('http://test', fetchMock.mock.calls[0]?.[1]);
  expect(sent.headers.get('content-type')).toContain('application/x-www-form-urlencoded');
  expect(await sent.text()).toBe('username=sara%2Ba%40example.com');
});

test('sends a file, and lets the browser name the type', async () => {
  answer({});
  const upload = new FormData();
  upload.append('file', new File(['Some text'], 'egypt.txt', { type: 'text/plain' }));
  await request('/data/upload/1', { method: 'POST', upload });
  const sent = new Request('http://test', fetchMock.mock.calls[0]?.[1]);
  expect(sent.headers.get('content-type')).toContain('multipart/form-data; boundary=');
  expect(await sent.text()).toContain('filename="egypt.txt"');
});

test('the code of a file or question error is kept, but not shown', async () => {
  answer({ signal: 'file_has_no_text' }, 400);
  expect(await failure()).toMatchObject({
    status: 400,
    signal: 'file_has_no_text',
    message: 'Something went wrong. Try again.',
  });
});

test('an error keeps the text from the API', async () => {
  answer({ detail: 'Invalid email or password.' }, 401);
  expect(await failure()).toMatchObject({
    status: 401,
    message: 'Invalid email or password.',
    fields: {},
  });
});

test('a 422 names each field once, with its first problem', async () => {
  const detail = [
    { loc: ['body', 'email'], msg: 'Not an email', type: 'value_error' },
    { loc: ['body', 'code'], msg: 'Too short', type: 'string_too_short' },
    { loc: ['body', 'code'], msg: 'Only digits', type: 'string_pattern_mismatch' },
  ];
  answer({ detail }, 422);
  expect(await failure()).toMatchObject({
    status: 422,
    message: 'Check the fields and try again.',
    fields: { email: 'Not an email', code: 'Too short' },
  });
});

test.each([
  ['a page from nginx', '<html>502 Bad Gateway</html>'],
  ['an empty body', ''],
  ['JSON without a detail', '{"error":"no"}'],
  ['JSON that is not an object', 'null'],
])('%s becomes a plain message', async (_, body) => {
  fetchMock.mockResolvedValue(new Response(body, { status: 502 }));
  expect(await failure()).toMatchObject({
    status: 502,
    message: 'Something went wrong. Try again.',
  });
});

test('a success that is not JSON is an error too', async () => {
  fetchMock.mockResolvedValue(new Response('<html></html>'));
  expect(await failure()).toMatchObject({ message: 'Something went wrong. Try again.' });
});

test('no connection', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
  expect(await failure()).toMatchObject({
    status: 0,
    message: "Can't reach the server. Check your connection and try again.",
  });
});
