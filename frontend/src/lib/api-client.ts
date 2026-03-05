/**
 * api-client.ts — Lightweight wrapper around fetch for the Graspd backend.
 *
 * Base URL defaults to the local dev server; override via VITE_API_BASE_URL.
 * All JSON helpers throw an `ApiError` on non-2xx responses so callers
 * can display `error.message` directly.
 */

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

// ─── Error class ──────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

async function handleResponse<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(
      res.status,
      body.error ?? body.message ?? `Request failed (${res.status})`,
      body.details,
    );
  }

  return body as T;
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
