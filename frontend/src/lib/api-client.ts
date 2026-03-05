/**
 * api-client.ts — Lightweight wrapper around fetch for the Graspd backend.
 *
 * Base URL defaults to the local dev server; override via VITE_API_BASE_URL.
 * All JSON helpers throw an `ApiError` on non-2xx responses so callers
 * can display `error.message` directly.
 */

const BASE: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:8080';

// ─── Error class ──────────────────────────────────────────────────────────────

export class ApiError extends Error {
  status: number;
  details?: Record<string, unknown>;

  constructor(status: number, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

interface ErrorBody {
  error?: string;
  message?: string;
  details?: Record<string, unknown>;
}

async function handleResponse<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as ErrorBody;

  if (!res.ok) {
    throw new ApiError(
      res.status,
      body.error ?? body.message ?? `Request failed (${res.status})`,
      body.details,
    );
  }

  return body as T;
}

/**
 * Stream a POST request and yield text chunks as they arrive.
 * Uses native fetch so it works in the browser with ReadableStream.
 */
export async function* apiStream(
  path: string,
  body: unknown,
): AsyncGenerator<string, void, unknown> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as ErrorBody;
    throw new ApiError(res.status, errBody.error ?? res.statusText, errBody.details);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error('No response body');

  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    yield decoder.decode(value, { stream: true });
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** GET request returning parsed JSON. */
export async function get<T = unknown>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  return handleResponse<T>(res);
}

/** POST JSON body. */
export async function post<T = unknown>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return handleResponse<T>(res);
}

/** POST multipart/form-data (e.g. file uploads). */
export async function postForm<T = unknown>(path: string, form: FormData): Promise<T> {
  // Don't set Content-Type — the browser adds the boundary automatically.
  const res = await fetch(`${BASE}${path}`, { method: 'POST', body: form });
  return handleResponse<T>(res);
}

/** DELETE request. */
export async function del<T = unknown>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { method: 'DELETE' });
  return handleResponse<T>(res);
}

// ─── Backwards-compatibility aliases ─────────────────────────────────────────

/** Alias of {@link get} — kept for tutoring/upload consumers. */
export const apiFetch = get;

/** Alias of {@link post} — kept for upload consumers. */
export const apiPost = post;
