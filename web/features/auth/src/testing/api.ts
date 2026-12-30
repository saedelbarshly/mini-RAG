import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

/** Stands in for the API. Each test says what it answers. */
export const api = vi.fn<typeof fetch>();
vi.stubGlobal('fetch', api);

afterEach(() => {
  cleanup();
  api.mockReset();
  sessionStorage.clear();
});

export const EMAIL = 'sara@example.com';

export const answer = (status: number, body: object = { message: 'ok' }) =>
  api.mockResolvedValueOnce(Response.json(body, { status }));

export const refuse = (status: number, detail = 'From the API') => answer(status, { detail });

/** The requests sent so far, as [endpoint, fields]. */
export const sent = () =>
  api.mock.calls.map(([url, init]) => [
    String(url).split('/').at(-1),
    init?.body instanceof URLSearchParams
      ? Object.fromEntries(init.body)
      : JSON.parse(String(init?.body)),
  ]);

export const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);

export const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });

export const press = (name: string) =>
  act(async () => void fireEvent.click(screen.getByRole('button', { name })));
