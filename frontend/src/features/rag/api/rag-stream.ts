/**
 * Generic RAG streaming client — shared across all AI features.
 *
 * Supports AbortSignal for cancelling in-flight streams (stop button).
 */

import { apiStream } from '@/lib/api-client';
import { ApiError } from '@/lib/api-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RagAskPayload {
  query: string;
  grade: number;
  subjectId: string;
  topicId?: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  sessionId?: string;
}

export interface RagStreamCallbacks {
  /** Called for every streamed token/chunk as it arrives. */
  onToken: (chunk: string) => void;
  /** Called once on any network / parsing error instead of tokens. */
  onError: (message: string) => void;
  /** Called once when the stream closes (success or error). */
  onDone: () => void;
}

// ─── Core function 
/**
 * Opens a streaming connection to POST /api/rag/ask and relays each token
 * via `onToken`, then calls `onDone` when the stream closes.
 *
 * Pass an AbortSignal to enable cancellation (e.g. stop streaming button).
 */
export async function streamRagAsk(
  payload: RagAskPayload,
  { onToken, onError, onDone }: RagStreamCallbacks,
  signal?: AbortSignal,
): Promise<void> {
  try {
    const stream = apiStream('/rag/ask', payload, undefined, signal);
    for await (const chunk of stream) {
      onToken(chunk);
    }
  } catch (err) {
    // Don't show error for user-initiated aborts
    if (err instanceof DOMException && err.name === 'AbortError') {
      // Intentional cancellation — no error message
    } else if (err instanceof ApiError) {
      onError(err.message || 'Sorry, something went wrong. Please try again.');
    } else if (err instanceof Error && err.message.trim()) {
      onError(err.message);
    } else {
      onError('Sorry, something went wrong. Please try again.');
    }
  } finally {
    onDone();
  }
}
