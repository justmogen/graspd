import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

import { notifyError, toErrorDedupeKey } from './error-notifier';
import { supabase } from './supabaseClient';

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

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response: normalise all errors into ApiError ─────────────────────────────

api.interceptors.response.use(
  (res) => res,
  (err: AxiosError<{ error?: string; message?: string; code?: string }>) => {
    const status = err.response?.status ?? 0;
    const body = err.response?.data;
    const message = body?.error ?? body?.message ?? err.message ?? 'Network error';
    const apiError = new ApiError(status, message, body);
    notifyError(apiError, {
      source: 'api',
      severity: status >= 500 || status === 0 ? 'error' : 'warning',
      dedupeKey: toErrorDedupeKey(apiError),
    });
    return Promise.reject(apiError);
  },
);

// ─── Shared auth helper — use this instead of calling supabase directly ───────
// Used by streaming/binary endpoints that can't use the axios instance.
export async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export { BASE_URL };

// ─── Streaming ────────────────────────────────────────────────────────────────
// Native fetch — axios doesn't expose ReadableStream in the browser.
// Auth header is kept in sync with the interceptor above manually.

export async function* apiStream(
  path: string,
  body: unknown,
  onHeaders?: (headers: Headers) => void,
  signal?: AbortSignal,
): AsyncGenerator<string, void, unknown> {
  const authHeaders = await getAuthHeaders();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...authHeaders,
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal,
  });

  if (onHeaders) {
    try {
      onHeaders(res.headers);
    } catch (err) {
      notifyError(err, { source: 'stream:onHeaders', severity: 'warning' });
    }
  }

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
    const apiError = new ApiError(res.status, errBody.error ?? res.statusText, errBody);
    notifyError(apiError, {
      source: 'stream',
      severity: res.status >= 500 ? 'error' : 'warning',
      dedupeKey: toErrorDedupeKey(apiError),
    });
    throw apiError;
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
