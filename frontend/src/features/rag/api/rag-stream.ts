/**
 * Generic RAG streaming client — shared across all AI features.
 *
 * Tutoring, General Chat, Quickfire and any future intent-based features
 * all call the same POST /api/rag/ask endpoint. This module decouples the
 * streaming logic from individual feature stores so each store only needs
 * to supply callbacks and the RAG layer handles HTTPStreaming.
 *
 * Usage in a feature store:
 *   await streamRagAsk(payload, {
 *     onToken: (chunk) => appendToLastMessage(chunk),
 *     onError: (msg)  => replaceLastMessageWith(msg),
 *     onDone:  ()     => set({ isStreaming: false }),
 *   });
 */

import { apiStream } from '@/lib/api-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RagAskPayload {
  query: string;
  grade: number;
  subject: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  sessionId?: string;
  strandLabel?: string;
}

export interface RagStreamCallbacks {
  /** Called for every streamed token/chunk as it arrives. */
  onToken: (chunk: string) => void;
  /** Called once on any network / parsing error instead of tokens. */
  onError: (message: string) => void;
  /** Called once when the stream closes (success or error). */
  onDone: () => void;
}

// ─── Core function ────────────────────────────────────────────────────────────

/**
 * Opens a streaming connection to POST /api/rag/ask and relays each token
 * via `onToken`, then calls `onDone` when the stream closes.
 *
 * On any error, calls `onError` with a user-facing message and still
 * calls `onDone` so callers can always reset their loading state.
 */
export async function streamRagAsk(
  payload: RagAskPayload,
  { onToken, onError, onDone }: RagStreamCallbacks,
): Promise<void> {
  try {
    const stream = apiStream('/rag/ask', payload);
    for await (const chunk of stream) {
      onToken(chunk);
    }
  } catch {
    onError('Sorry, something went wrong. Please try again.');
  } finally {
    onDone();
  }
}
