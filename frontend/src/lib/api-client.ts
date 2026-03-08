import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

export class ApiError extends Error {
  readonly status: number;
  /** Typed error code forwarded from the backend (e.g. 'NOT_FOUND') */
  readonly code: string | undefined;
  readonly body: unknown;

  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = (body as { code?: string } | undefined)?.code;
    this.body = body;
  }
}

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

export default api;

// ─── Request: inject Supabase access token ────────────────────────────────────

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // TODO: make async + uncomment once Supabase auth is wired
  // const { data } = await supabase.auth.getSession();
  // const token = data.session?.access_token;
  // if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response: normalise all errors into ApiError ─────────────────────────────

api.interceptors.response.use(
  (res) => res,
  (err: AxiosError<{ error?: string; message?: string; code?: string }>) => {
    const status = err.response?.status ?? 0;
    const body = err.response?.data;
    const message = body?.error ?? body?.message ?? err.message ?? 'Network error';
    return Promise.reject(new ApiError(status, message, body));
  },
);

// ─── Streaming ────────────────────────────────────────────────────────────────
// Native fetch — axios doesn't expose ReadableStream in the browser.
// Auth header is kept in sync with the interceptor above manually.

export async function* apiStream(
  path: string,
  body: unknown,
  // optional callback receives the raw response object before streaming begins
  onHeaders?: (headers: Headers) => void,
): AsyncGenerator<string, void, unknown> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  // TODO: uncomment once Supabase auth is wired
  // const { data } = await supabase.auth.getSession();
  // const token = data.session?.access_token;
  // if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (onHeaders) {
    try {
      onHeaders(res.headers);
    } catch (err) {
      console.warn('[apiStream] onHeaders callback threw', err);
    }
  }

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
    throw new ApiError(res.status, errBody.error ?? res.statusText, errBody);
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
