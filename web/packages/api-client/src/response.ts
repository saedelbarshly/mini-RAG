export const API_PATH = '/api/v1';

const UNKNOWN = 'Something went wrong. Try again.';

/** A request that did not work. The message can be shown to the user. */
export class ApiError extends Error {
  override name = 'ApiError';

  constructor(
    message: string,
    /** The HTTP status, or 0 when there was no answer. */
    readonly status: number,
    /** For a 422: the first problem of each field, by field name. */
    readonly fields: Record<string, string> = {},
    /** From the file and question endpoints: a code such as "file_has_no_text". Not for the user. */
    readonly signal?: string,
  ) {
    super(message);
  }
}

/** FastAPI sends a text, or a list with one entry for each problem in the body. */
function toError(status: number, body: unknown): ApiError {
  const { detail, signal } = (body ?? {}) as { detail?: unknown; signal?: unknown };
  if (typeof signal === 'string') return new ApiError(UNKNOWN, status, {}, signal);
  if (typeof detail === 'string') return new ApiError(detail, status);
  if (!Array.isArray(detail)) return new ApiError(UNKNOWN, status);

  const fields: Record<string, string> = {};
  for (const { loc, msg } of detail as { loc: (string | number)[]; msg: string }[]) {
    fields[String(loc.at(-1))] ??= msg;
  }
  return new ApiError('Check the fields and try again.', status, fields);
}

/** Sends the request and returns its JSON. Everything else becomes an ApiError. */
export async function send<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  // Undefined when the answer is not JSON, such as an error page from nginx.
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) throw toError(response.status, body);
  if (body === undefined) throw new ApiError(UNKNOWN, response.status);
  return body as T;
}
