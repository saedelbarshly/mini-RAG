import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useQuestions } from './useQuestions';

/** Stands in for the API. Each test says what it answers. */
const api = vi.fn<typeof fetch>();
vi.stubGlobal('fetch', api);
afterEach(() => api.mockReset());

const answer = (body: object, status = 200) =>
  api.mockResolvedValueOnce(Response.json(body, { status }));

function open() {
  const onSessionEnded = vi.fn();
  const { result } = renderHook(() => useQuestions(7, onSessionEnded));
  return {
    result,
    onSessionEnded,
    ask: (question: string) => act(async () => result.current.ask(question)),
    retry: () => act(async () => result.current.retry(result.current.exchanges[0]!)),
  };
}

test('a question is sent, and its answer is shown under it', async () => {
  const { ask, result } = open();
  answer({ answer: 'Howard Carter, in 1922.' });
  await ask('Who found the tomb?');

  const [url, init] = api.mock.calls[0]!;
  expect(url).toBe('/api/v1/nlp/index/answer/7');
  expect(JSON.parse(String(init?.body))).toEqual({ text: 'Who found the tomb?' });
  await vi.waitFor(() =>
    expect(result.current.exchanges).toEqual([
      {
        id: 'question-1',
        question: 'Who found the tomb?',
        answer: [{ id: 'question-1-answer', text: 'Howard Carter, in 1922.' }],
      },
    ]),
  );
});

test('two questions at once each keep their own answer', async () => {
  const { ask, result } = open();
  let finishFirst: (response: Response) => void = () => {};
  api.mockReturnValueOnce(new Promise((resolve) => (finishFirst = resolve)));
  await ask('first');
  answer({ answer: 'second answer' });
  await ask('second');
  await act(async () => finishFirst(Response.json({ answer: 'first answer' })));

  await vi.waitFor(() =>
    expect(result.current.exchanges.map(({ answer }) => answer?.[0]?.text)).toEqual([
      'first answer',
      'second answer',
    ]),
  );
});

test('a question that fails stays, and can be sent again', async () => {
  const { ask, retry, result } = open();
  answer({ signal: 'rag_answer_error' }, 400);
  await ask('Who found the tomb?');
  await vi.waitFor(() =>
    expect(result.current.exchanges[0]).toMatchObject({
      question: 'Who found the tomb?',
      problem: 'No answer came back.',
    }),
  );

  answer({ answer: 'Howard Carter.' });
  await retry();
  await vi.waitFor(() => expect(result.current.exchanges[0]?.answer).toBeDefined());
  expect(result.current.exchanges).toHaveLength(1);
  expect(result.current.exchanges[0]?.problem).toBeUndefined();
});

test('when the session has ended, the page is told', async () => {
  const { ask, onSessionEnded } = open();
  answer({ detail: 'Could not validate credentials.' }, 401);
  await ask('Who found the tomb?');
  await vi.waitFor(() => expect(onSessionEnded).toHaveBeenCalledTimes(1));
});
