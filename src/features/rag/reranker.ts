/**
 * reranker.ts — Cohere Rerank v3.5 wrapper.
 *
 * Takes top-N retrieval candidates and re-scores them via Cohere's
 * cross-encoder reranker for precision-boosted ordering.
 *
 * Uses raw fetch (no extra SDK dependency) against the Cohere v2 Rerank API.
 * Env: COHERE_API_KEY (same key used for embeddings).
 */

import { RERANK_MODEL } from './models.js';

// ─── Config ───────────────────────────────────────────────────────────────────

const COHERE_RERANK_URL = 'https://api.cohere.com/v2/rerank';
const DEFAULT_TOP_N = 8;
const RETRY_LIMIT = 2;
const RETRY_DELAY_MS = 2_000;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RerankCandidate {
  /** Original index in the input array. */
  index: number;
  /** The text content to re-rank. */
  text: string;
}

export interface RerankResult {
  /** Original index from the candidates array. */
  index: number;
  /** Cohere relevance score (0–1, higher = more relevant). */
  relevanceScore: number;
}

interface CohereRerankResponse {
  id: string;
  results: Array<{
    index: number;
    relevance_score: number;
  }>;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function getApiKey(): string {
  const key = process.env.COHERE_API_KEY;
  if (!key) throw new Error('[reranker] COHERE_API_KEY is not set');
  return key;
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Re-rank candidate chunks against a query using Cohere Rerank v3.5.
 *
 * @param query   - The student's search query.
 * @param candidates - Array of { index, text } objects from initial retrieval.
 * @param topN    - How many top results to return (default: 8).
 * @returns Sorted array of { index, relevanceScore }, highest score first.
 */
export async function rerankChunks(
  query: string,
  candidates: RerankCandidate[],
  topN: number = DEFAULT_TOP_N,
): Promise<RerankResult[]> {
  if (candidates.length === 0) return [];
  if (candidates.length <= topN) {
    // Fewer candidates than topN — still rerank for ordering.
    topN = candidates.length;
  }

  const apiKey = getApiKey();
  const documents = candidates.map((c) => c.text);

  for (let attempt = 0; attempt <= RETRY_LIMIT; attempt++) {
    const res = await fetch(COHERE_RERANK_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: RERANK_MODEL,
        query,
        documents,
        top_n: topN,
        return_documents: false,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as CohereRerankResponse;
      return data.results.map((r) => ({
        index: candidates[r.index]!.index,
        relevanceScore: r.relevance_score,
      }));
    }

    // Rate limit (429) or transient server error (5xx) — retry
    if ((res.status === 429 || res.status >= 500) && attempt < RETRY_LIMIT) {
      const delay = RETRY_DELAY_MS * 2 ** attempt;
      console.warn(`[reranker] ${res.status} — retry ${attempt + 1}/${RETRY_LIMIT} in ${delay}ms`);
      await sleep(delay);
      continue;
    }

    const body = await res.text().catch(() => '');
    throw new Error(`[reranker] Cohere API ${res.status}: ${body.slice(0, 300)}`);
  }

  throw new Error('[reranker] Exceeded retry limit');
}
