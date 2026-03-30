export function buildConversationCreationKey(
  mode: 'deep_dive' | 'quickfire',
  subjectId: string,
  topicId: string | null,
): string {
  return `${mode}:${subjectId}:${topicId ?? 'none'}`;
}

export function isActiveRequest(
  activeStreamRequestId: string | null,
  requestId: string,
): boolean {
  return activeStreamRequestId === requestId;
}

export function nextStreamRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `stream-${crypto.randomUUID()}`;
  }

  return `stream-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isAbortLikeError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return true;
  }

  if (!error || typeof error !== 'object') {
    return false;
  }

  const candidate = error as { name?: unknown; code?: unknown };
  return candidate.name === 'CanceledError' || candidate.code === 'ERR_CANCELED';
}
