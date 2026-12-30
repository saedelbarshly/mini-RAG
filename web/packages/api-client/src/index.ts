import type { components } from './generated/schema';
import { API_PATH, send } from './response';

export { ApiError } from './response';

/** What the API receives and returns. Run `pnpm generate` here after changing the backend. */
export type Schemas = components['schemas'];

export interface RequestOptions {
  method?: string;
  json?: object;
  /** For login, which FastAPI reads as a form. */
  form?: Record<string, string>;
  /** For sending files. */
  upload?: FormData;
}

/** Calls the API from the browser, for example `request('/user/profile')`. */
export function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method, json, form, upload } = options;
  return send<T>(API_PATH + path, {
    method,
    // The browser names the type of a form or an upload by itself.
    headers: json && { 'Content-Type': 'application/json' },
    body: json ? JSON.stringify(json) : (upload ?? (form && new URLSearchParams(form))),
  });
}
