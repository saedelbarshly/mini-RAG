import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { StoredFile } from '../api/files';
import { useFiles } from './useFiles';

/** Stands in for the API. Each test says what it answers. */
const api = vi.fn<typeof fetch>();
vi.stubGlobal('fetch', api);
afterEach(() => api.mockReset());

const answer = (body: object, status = 200) =>
  api.mockResolvedValueOnce(Response.json(body, { status }));
const refuse = (signal: string) => answer({ signal }, 400);

const uploaded = (id: string) => answer({ file_id: id });
const read = () => answer({ inserted_chunks: 1 });
const indexed = (inserted = 1, total = inserted, next: number | null = null) =>
  answer({ inserted_item_count: inserted, total_item_count: total, next_page: next });

/** The requests sent so far, as [endpoint, body]. A file becomes its name and type. */
const sent = () =>
  api.mock.calls.map(([url, init]) => {
    const file = init?.body instanceof FormData ? (init.body.get('file') as File) : undefined;
    return [
      String(url).replace('/api/v1/', ''),
      file ? `${file.name} ${file.type}` : JSON.parse(String(init?.body)),
    ];
  });

const text = (name: string) => new File(['Some text'], name);

function open(files: StoredFile[] = []) {
  const onSessionEnded = vi.fn();
  const { result } = renderHook(() => useFiles({ project_id: 7, files }, onSessionEnded));
  return {
    result,
    onSessionEnded,
    /** Waits until every file is done. */
    add: (...chosen: File[]) => act(async () => result.current.add(chosen)),
    retry: (id: string) => act(async () => result.current.retry(id)),
    list: () => result.current.files.map(({ name, state, info }) => [name, state, info]),
  };
}

test('a file is uploaded, read and made searchable', async () => {
  const { add, list } = open();
  uploaded('31');
  read();
  indexed();
  await add(text('egypt.txt'));

  expect(sent()).toEqual([
    ['data/upload/7', 'egypt.txt text/plain'],
    ['data/process/7', { file_id: '31' }],
    ['nlp/index/push/7', { file_id: '31', page: 1 }],
  ]);
  await vi.waitFor(() => expect(list()).toEqual([['egypt', 'ready', '1 KB']]));
});

test('a long file is indexed in steps, and the percentage grows', async () => {
  const { add, list } = open();
  uploaded('31');
  read();
  indexed(480, 1000, 6);
  let finish: (response: Response) => void = () => {};
  api.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  await add(text('long.txt'));
  await vi.waitFor(() => expect(list()).toEqual([['long', 'reading', 'Getting ready, 48%']]));
  expect(sent().at(-1)).toEqual(['nlp/index/push/7', { file_id: '31', page: 6 }]);

  const lastStep = { inserted_item_count: 520, total_item_count: 1000, next_page: null };
  await act(async () => finish(Response.json(lastStep)));
  await vi.waitFor(() => expect(list()[0]?.[1]).toBe('ready'));
});

test('refused files are named, and the others still go through', async () => {
  const { add, list, result } = open();
  uploaded('31');
  read();
  indexed();
  await add(new File(['x'], 'photo.png'), text('good.txt'), new File([], 'empty.txt'));

  expect(result.current.problems).toEqual([
    'photo.png: only PDF and plain text files work',
    'empty.txt is empty',
  ]);
  await vi.waitFor(() => expect(list()).toEqual([['good', 'ready', '1 KB']]));
});

test('a file that can never work says why, and the next one goes on', async () => {
  const { add, result } = open();
  uploaded('31');
  refuse('file_has_no_text');
  uploaded('32');
  read();
  indexed();
  await add(text('scan.pdf'), text('good.txt'));

  await vi.waitFor(() =>
    expect(result.current.files.map(({ state }) => state)).toEqual(['failed', 'ready']),
  );
  expect(result.current.files[0]).toMatchObject({
    info: 'No text found. Try a version with selectable text',
    canRetry: false,
  });
});

test('trying again does not upload the file a second time', async () => {
  const { add, retry, result } = open();
  uploaded('31');
  read();
  refuse('insert_into_vector_db_error');
  await add(text('egypt.txt'));
  await vi.waitFor(() =>
    expect(result.current.files[0]).toMatchObject({
      state: 'failed',
      info: 'Something went wrong. Press to try again',
      canRetry: true,
    }),
  );

  api.mockClear();
  read();
  indexed();
  await retry(result.current.files[0]!.id);
  await vi.waitFor(() => expect(result.current.files[0]?.state).toBe('ready'));
  expect(sent().map(([url]) => url)).toEqual(['data/process/7', 'nlp/index/push/7']);
});

test('files from an earlier visit show how far they came', async () => {
  const file = (id: string, status: StoredFile['status'], error: string | null = null) => ({
    id,
    name: `${status}.txt`,
    size: 2048,
    status,
    error,
  });
  const { list, retry, result } = open([
    file('1', 'ready'),
    file('2', 'failed', 'file_not_utf8'),
    file('3', 'uploaded'),
  ]);
  expect(list()).toEqual([
    ['ready', 'ready', '2 KB'],
    ['failed', 'failed', 'Save this text as UTF-8, then add it again'],
    ['uploaded', 'failed', 'Not finished. Press to try again'],
  ]);
  expect(result.current.files.map(({ hue }) => hue)).toEqual(['sky', 'peach', 'mint']);

  read();
  indexed();
  await retry('3');
  await vi.waitFor(() => expect(result.current.files[2]?.state).toBe('ready'));
  expect(sent()[0]).toEqual(['data/process/7', { file_id: '3' }]);
});

test('without a connection it says so', async () => {
  const { add, result } = open();
  api.mockRejectedValueOnce(new TypeError('Failed to fetch'));
  await add(text('egypt.txt'));
  await vi.waitFor(() =>
    expect(result.current.files[0]?.info).toBe("Can't reach the server. Press to try again"),
  );
});

test('when the session has ended, the page is told', async () => {
  const { add, onSessionEnded } = open();
  answer({ detail: 'Could not validate credentials.' }, 401);
  await add(text('egypt.txt'));
  await vi.waitFor(() => expect(onSessionEnded).toHaveBeenCalledTimes(1));
});
