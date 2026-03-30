/**
 * retriever.ts — Hybrid RAG retriever with Cohere re-ranking.
 *
 * Pipeline (per student query):
 *   1. Embed the query via Cohere embed-v4.0 (1024-dim).
 *   2. Run TWO parallel searches:
 *      a. pgvector cosine similarity (semantic)
 *      b. tsvector ts_rank (keyword / BM25-style)
 *   3. Merge results via Reciprocal Rank Fusion (RRF, k=60).
 *   4. Over-retrieve top-20 → re-rank with Cohere Rerank v3.5.
 *   5. Return top-N ranked chunks.
 *
 * Per-bucket limits are now dynamic — driven by `queryRewriter.ts`
 * intent classification (tutoring / exam_practice / explanation / check_work).
 */

import { embeddingModel } from './models.ts';
import { embed } from 'ai';
import { sql, type SQL } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumChunks } from '../../db/schema.ts';
import { rerankChunks } from './reranker.ts';
import { AppError } from '../../lib/AppError.ts';

const DEFAULT_BUCKET_TOP_K: Record<string, number> = {
  notes: 4,
  curriculum_design: 2,
  knec_exam: 3,
  knec_scoring_guide: 2,
  scheme_of_work: 1,
  lesson_plan: 1,
};

/** RRF merge constant — standard value from the original RRF paper. */
const RRF_K = 60;

/** How many candidates to over-retrieve before re-ranking. */
const RERANK_POOL_SIZE = 20;

export interface RetrievalInput {
  query: string;
  grade: number;
  abortSignal?: AbortSignal;
  subjectId?: string;
  topicId?: string;
  contentTypes?: string[];
  bucketWeights?: Record<string, number>;
  totalLimit?: number;
  /** Set false to skip re-ranking (e.g. for background ingestion tests). */
  enableRerank?: boolean;
}

export interface RetrievedChunk {
  chunkText: string;
  chunkType: 'text' | 'table';
  contentType: string;
  score: number;
}

export type RetrievalWideningLevel =
  | 'exact_topic'
  | 'subject_grade'
  | 'grade_all_subjects'
  | 'none';

export interface RetrievalResult {
  chunks: RetrievedChunk[];
  wideningLevel: RetrievalWideningLevel;
}

// ─── Shared row shape from both SQL queries ───────────────────────────────────

interface RawRow {
  [key: string]: unknown;
  id: string;
  chunk_text: string;
  chunk_type: string;
  content_type: string;
  rank_score: number;
}

// ─── RRF merge ────────────────────────────────────────────────────────────────

interface MergedCandidate extends RawRow {
  rrfScore: number;
}

function rrfMerge(vectorRows: RawRow[], ftsRows: RawRow[]): MergedCandidate[] {
  const scoreMap = new Map<string, MergedCandidate>();

  const addScores = (rows: RawRow[]) => {
    for (const [rank, row] of rows.entries()) {
      const existing = scoreMap.get(row.id);
      const increment = 1 / (RRF_K + rank + 1);
      if (existing) {
        existing.rrfScore += increment;
      } else {
        scoreMap.set(row.id, { ...row, rrfScore: increment });
      }
    }
  };

  addScores(vectorRows);
  addScores(ftsRows);

  return [...scoreMap.values()].sort((a, b) => b.rrfScore - a.rrfScore);
}

// ─── SQL helpers ──────────────────────────────────────────────────────────────

function buildBucketCase(types: string[], weights: Record<string, number>): SQL {
  const clauses = types.map((ct) => sql`WHEN ${ct} THEN ${weights[ct] ?? 2}`);
  return clauses.length > 0 ? sql.join(clauses, sql.raw(' ')) : sql.empty();
}

function buildTypeList(types: string[]): SQL {
  const values = types.map((ct) => sql`${ct}`);
  return values.length > 0 ? sql.join(values, sql`, `) : sql``;
}

// ─── Main export ──────────────────────────────────────────────────────────────

async function retrieveContextAtScope(
  input: RetrievalInput,
  scope: { topicId?: string },
): Promise<RetrievedChunk[]> {
  const {
    query,
    grade,
    abortSignal,
    contentTypes = Object.keys(DEFAULT_BUCKET_TOP_K),
    bucketWeights = DEFAULT_BUCKET_TOP_K,
    totalLimit = 8,
    enableRerank = true,
  } = input;

  const effectiveContentTypes =
    contentTypes.length > 0 ? contentTypes : Object.keys(DEFAULT_BUCKET_TOP_K);

  if (abortSignal?.aborted) {
    throw new AppError(503, 'INTERNAL_ERROR', 'Request was cancelled before retrieval.');
  }

  // 1. Embed the query
  const { embedding: queryEmbedding } = await embed({
    model: embeddingModel,
    value: query,
    // search_query pairs with search_document used at ingestion time.
    // outputDimension must match the schema's vector(1024) column.
    providerOptions: {
      cohere: { inputType: 'search_query', outputDimension: 1024 },
    },
  });
  const vecLiteral = `[${queryEmbedding.join(',')}]`;

  const bucketCases = buildBucketCase(effectiveContentTypes, bucketWeights);
  const typeList = buildTypeList(effectiveContentTypes);
  const poolSize = enableRerank ? RERANK_POOL_SIZE : totalLimit;

  const topicPredicate = scope.topicId ? sql`AND c.topic_id = ${scope.topicId}` : sql.empty();
  const subjectPredicate = input.subjectId
    ? sql`AND c.subject_id = ${input.subjectId}`
    : sql.empty();

  // 2. Run vector search + FTS in parallel
  const [vectorResult, ftsResult] = await Promise.all([
    // ── A. pgvector cosine similarity
    db.execute<RawRow>(sql`
      WITH ranked AS (
        SELECT c.id, c.chunk_text, c.chunk_type, c.content_type,
               1 - (c.embedding <=> ${vecLiteral}::vector) AS rank_score,
               ROW_NUMBER() OVER (
                 PARTITION BY c.content_type
                 ORDER BY c.embedding <=> ${vecLiteral}::vector ASC
               ) AS rn,
               CASE c.content_type ${bucketCases} ELSE 2 END AS bucket_limit
        FROM ${curriculumChunks} c
        WHERE c.grade = ${grade}
          ${subjectPredicate}
          ${topicPredicate}
          AND c.content_type IN (${typeList})
      )
      SELECT id, chunk_text, chunk_type, content_type,
              rank_score
      FROM ranked WHERE rn <= bucket_limit
      ORDER BY rank_score DESC LIMIT ${poolSize}
    `),

    // ── B. tsvector full-text search ───────────────────────────────────
    db.execute<RawRow>(sql`
      SELECT c.id, c.chunk_text, c.chunk_type, c.content_type,
             ts_rank(to_tsvector('english', c.chunk_text), plainto_tsquery('english', ${query})) AS rank_score
      FROM ${curriculumChunks} c
      WHERE c.grade = ${grade}
        ${subjectPredicate}
        ${topicPredicate}
        AND c.content_type IN (${typeList})
        AND to_tsvector('english', c.chunk_text) @@ plainto_tsquery('english', ${query})
      ORDER BY rank_score DESC LIMIT ${poolSize}
    `),
  ]);

  if (abortSignal?.aborted) {
    throw new AppError(503, 'INTERNAL_ERROR', 'Request was cancelled during retrieval.');
  }

  // 3. RRF merge
  const merged = rrfMerge(vectorResult.rows, ftsResult.rows);
  const candidates = merged.slice(0, poolSize);

  if (candidates.length === 0) return [];

  // 4. Re-rank (optional — requires COHERE_API_KEY)
  let finalOrder: Array<{ idx: number; score: number }>;

  if (enableRerank && process.env.COHERE_API_KEY) {
    const reranked = await rerankChunks(
      query,
      candidates.map((c, i) => ({ index: i, text: c.chunk_text })),
      totalLimit,
      abortSignal,
    );
    finalOrder = reranked.map((r) => ({ idx: r.index, score: r.relevanceScore }));
  } else {
    finalOrder = candidates
      .slice(0, totalLimit)
      .map((_, i) => ({ idx: i, score: candidates[i]!.rrfScore }));
  }

  // 5. Build final output
  const results: RetrievedChunk[] = [];
  const seen = new Set<string>();

  for (const { idx, score } of finalOrder) {
    const c = candidates[idx]!;
    const key = c.chunk_text.slice(0, 120);
    if (seen.has(key)) continue;
    seen.add(key);

    const chunk: RetrievedChunk = {
      chunkText: c.chunk_text,
      chunkType: c.chunk_type as RetrievedChunk['chunkType'],
      contentType: c.content_type,
      score,
    };

    results.push(chunk);
  }

  return results;
}

export async function retrieveContext(input: RetrievalInput): Promise<RetrievalResult> {
  if (input.topicId) {
    const exact = await retrieveContextAtScope(input, { topicId: input.topicId });
    if (exact.length > 0) {
      return { chunks: exact, wideningLevel: 'exact_topic' };
    }
  }

  const widened = await retrieveContextAtScope(input, {});
  if (widened.length > 0) {
    return {
      chunks: widened,
      wideningLevel: input.subjectId ? 'subject_grade' : 'grade_all_subjects',
    };
  }

  return { chunks: [], wideningLevel: 'none' };
}
