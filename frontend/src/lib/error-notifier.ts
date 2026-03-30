export interface AppErrorNotice {
  id: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
  dedupeKey: string;
  source?: string;
}

export interface NotifyErrorOptions {
  source?: string;
  severity?: AppErrorNotice['severity'];
  dedupeKey?: string;
  dedupeWindowMs?: number;
}

type Listener = (notice: AppErrorNotice) => void;

const listeners = new Set<Listener>();
const DEFAULT_DEDUPE_WINDOW_MS = 3000;
const dedupeSeenAt = new Map<string, number>();

function nextId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `err-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function toErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof Error) {
    const msg = error.message.trim();
    return msg.length > 0 ? msg : fallback;
  }

  if (typeof error === 'string') {
    const msg = error.trim();
    return msg.length > 0 ? msg : fallback;
  }

  return fallback;
}

function getErrorFingerprint(error: unknown): string {
  if (error && typeof error === 'object') {
    const status = (error as { status?: unknown }).status;
    const code = (error as { code?: unknown }).code;
    const message = (error as { message?: unknown }).message;

    const statusPart = typeof status === 'number' ? String(status) : 'na';
    const codePart = typeof code === 'string' ? code : 'na';
    const messagePart = typeof message === 'string' ? message.trim() : toErrorMessage(error);
    return `${statusPart}|${codePart}|${messagePart}`;
  }

  if (typeof error === 'string') {
    return `na|na|${error.trim()}`;
  }

  return `na|na|${toErrorMessage(error)}`;
}

export function toErrorDedupeKey(error: unknown, prefix = 'http'): string {
  const fingerprint = getErrorFingerprint(error);
  return `${prefix}:${fingerprint}`;
}

function shouldSuppressNotice(dedupeKey: string, dedupeWindowMs: number): boolean {
  const now = Date.now();
  const previous = dedupeSeenAt.get(dedupeKey);

  dedupeSeenAt.set(dedupeKey, now);
  if (dedupeSeenAt.size > 200) {
    const cutoff = now - Math.max(dedupeWindowMs, DEFAULT_DEDUPE_WINDOW_MS);
    for (const [key, seenAt] of dedupeSeenAt) {
      if (seenAt < cutoff) dedupeSeenAt.delete(key);
    }
  }

  return typeof previous === 'number' && now - previous < dedupeWindowMs;
}

export function notifyError(error: unknown, options?: string | NotifyErrorOptions): void {
  const normalizedOptions: NotifyErrorOptions =
    typeof options === 'string' ? { source: options } : (options ?? {});
  const dedupeWindowMs = normalizedOptions.dedupeWindowMs ?? DEFAULT_DEDUPE_WINDOW_MS;
  const dedupeKey = normalizedOptions.dedupeKey ?? toErrorDedupeKey(error);

  if (shouldSuppressNotice(dedupeKey, dedupeWindowMs)) {
    return;
  }

  const notice: AppErrorNotice = {
    id: nextId(),
    message: toErrorMessage(error),
    severity: normalizedOptions.severity ?? 'error',
    dedupeKey,
    ...(normalizedOptions.source ? { source: normalizedOptions.source } : {}),
  };

  for (const listener of listeners) {
    listener(notice);
  }
}

export function subscribeToErrors(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
