/**
 * Generic RAG streaming client — shared across all AI features.
 * Supports AbortSignal for cancelling in-flight streams (stop button).
 */

import { apiStream } from '@/lib/api-client';
import { ApiError } from '@/lib/api-client';

export interface RagAskPayload {
  query: string;
  grade: number;
  mode: 'deep_dive' | 'quickfire';
  contextMode: 'general' | 'subject' | 'topic';
  subjectId?: string;
  topicId?: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  conversationId?: string;
}

export interface RagResponseMeta {
  contextMode: 'general' | 'subject' | 'topic';
  wideningLevel: 'exact_topic' | 'subject_grade' | 'grade_all_subjects' | 'none';
  chunks: number;
}

export interface RagStreamCallbacks {
  /** Called for every streamed token/chunk as it arrives. */
  onToken: (chunk: string) => void;
  /** Called once on any network / parsing error instead of tokens. */
  onError: (message: string) => void;
  /** Called once when response headers are received. */
  onMeta?: (meta: RagResponseMeta) => void;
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
  { onToken, onError, onMeta, onDone }: RagStreamCallbacks,
  signal?: AbortSignal,
): Promise<void> {
  try {
    const stream = apiStream(
      '/rag/ask',
      payload,
      (headers) => {
        if (!onMeta) return;

        const contextMode = headers.get('X-Graspd-Context-Mode');
        const wideningLevel = headers.get('X-Graspd-Widening-Level');
        const chunks = Number(headers.get('X-Graspd-Chunks') ?? '0');

        const safeContextMode: RagResponseMeta['contextMode'] =
          contextMode === 'general' || contextMode === 'subject' || contextMode === 'topic'
            ? contextMode
            : payload.contextMode;

        const safeWideningLevel: RagResponseMeta['wideningLevel'] =
          wideningLevel === 'exact_topic' ||
          wideningLevel === 'subject_grade' ||
          wideningLevel === 'grade_all_subjects' ||
          wideningLevel === 'none'
            ? wideningLevel
            : 'none';

        onMeta({
          contextMode: safeContextMode,
          wideningLevel: safeWideningLevel,
          chunks: Number.isFinite(chunks) ? chunks : 0,
        });
      },
      signal,
    );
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
