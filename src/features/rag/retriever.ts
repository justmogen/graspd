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
 *   5. Return top-N chunks with image metadata attached.
 *
 * Per-bucket limits are now dynamic — driven by `queryRewriter.ts`
 * intent classification (tutoring / exam_practice / explanation / check_work).
 */

import { embeddingModel } from './models.js';
import { embed } from 'ai';
import { sql } from 'drizzle-orm';
import db from '../../db/client.js';
import { curriculumChunks, curriculumImages } from '../../db/schema.js';
import { rerankChunks } from './reranker.js';

// ─── Defaults ─────────────────────────────────────────────────────────────────

const DEFAULT_BUCKET_TOP_K: Record<string, number> = {
  notes: 4, curriculum_design: 2, knec_exam: 3,
  knec_scoring_guide: 2, scheme_of_work: 1, lesson_plan: 1,
};

/** RRF merge constant — standard value from the original RRF paper. */
const RRF_K = 60;

/** How many candidates to over-retrieve before re-ranking. */
const RERANK_POOL_SIZE = 20;

// ─── Public types ─────────────────────────────────────────────────────────────

export interface RetrievalInput {
  query: string;
  grade: number;
  subject: string;
  contentTypes?: string[];
  bucketWeights?: Record<string, number>;
  totalLimit?: number;
  /** Set false to skip re-ranking (e.g. for background ingestion tests). */
  enableRerank?: boolean;
}

export interface RetrievedChunk {
  chunkText:      string;
  chunkType:      'text' | 'image' | 'table';
  contentType:    string;
  sectionHeading: string | null;
  strand:         string | null;
  subStrand:      string | null;
  score:          number;
  /** Present only for image chunks. */
  image?: {
    imageId:      string;
    storagePath:  string | null;
    caption:      string;
    tags:         string[] | null;
    mimeType:     string;
  };
}

// ─── Shared row shape from both SQL queries ───────────────────────────────────

interface RawRow {
  [key: string]: unknown;
  id:              string;
  chunk_text:      string;
  chunk_type:      string;
  content_type:    string;
  section_heading: string | null;
  strand:          string | null;
  sub_strand:      string | null;
  image_id:        string | null;
  rank_score:      number;
}

// ─── RRF merge ────────────────────────────────────────────────────────────────

interface MergedCandidate extends RawRow {
  rrfScore: number;
}

function rrfMerge(vectorRows: RawRow[], ftsRows: RawRow[]): MergedCandidate[] {
  const scoreMap = new Map<string, MergedCandidate>();

  const addScores = (rows: RawRow[]) => {
    rows.forEach((row, rank) => {
      const existing = scoreMap.get(row.id);
      const increment = 1 / (RRF_K + rank + 1);
      if (existing) {
        existing.rrfScore += increment;
      } else {
        scoreMap.set(row.id, { ...row, rrfScore: increment });
      }
    });
  };

  addScores(vectorRows);
  addScores(ftsRows);

  return [...scoreMap.values()].sort((a, b) => b.rrfScore - a.rrfScore);
}

// ─── SQL helpers ──────────────────────────────────────────────────────────────

function buildBucketCase(types: string[], weights: Record<string, number>): string {
  return types.map((ct) => `WHEN '${ct}' THEN ${weights[ct] ?? 2}`).join(' ');
}

function buildTypeList(types: string[]): string {
  return types.map((ct) => `'${ct}'`).join(',');
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function retrieveContext(input: RetrievalInput): Promise<RetrievedChunk[]> {
  const {
    query,
    grade,
    subject,
    contentTypes = Object.keys(DEFAULT_BUCKET_TOP_K),
    bucketWeights = DEFAULT_BUCKET_TOP_K,
    totalLimit = 8,
    enableRerank = true,
  } = input;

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

  const bucketCases = buildBucketCase(contentTypes, bucketWeights);
  const typeList = buildTypeList(contentTypes);
  const poolSize = enableRerank ? RERANK_POOL_SIZE : totalLimit;

  // 2. Run vector search + FTS in parallel
  const [vectorResult, ftsResult] = await Promise.all([
    // ── A. pgvector cosine similarity ──────────────────────────────────
    db.execute<RawRow>(sql`
      WITH ranked AS (
        SELECT c.id, c.chunk_text, c.chunk_type, c.content_type,
               c.section_heading, c.strand, c.sub_strand, c.image_id,
               1 - (c.embedding <=> ${sql.raw(`'${vecLiteral}'::vector`)}) AS rank_score,
               ROW_NUMBER() OVER (
                 PARTITION BY c.content_type
                 ORDER BY c.embedding <=> ${sql.raw(`'${vecLiteral}'::vector`)} ASC
               ) AS rn,
               CASE c.content_type ${sql.raw(bucketCases)} ELSE 2 END AS bucket_limit
        FROM ${curriculumChunks} c
        WHERE c.grade = ${grade} AND c.subject = ${subject}
          AND c.content_type IN (${sql.raw(typeList)})
      )
      SELECT id, chunk_text, chunk_type, content_type,
             section_heading, strand, sub_strand, image_id, rank_score
      FROM ranked WHERE rn <= bucket_limit
      ORDER BY rank_score DESC LIMIT ${poolSize}
    `),

    // ── B. tsvector full-text search ───────────────────────────────────
    db.execute<RawRow>(sql`
      SELECT c.id, c.chunk_text, c.chunk_type, c.content_type,
             c.section_heading, c.strand, c.sub_strand, c.image_id,
             ts_rank(c.chunk_tsv, plainto_tsquery('english', ${query})) AS rank_score
      FROM ${curriculumChunks} c
      WHERE c.grade = ${grade} AND c.subject = ${subject}
        AND c.content_type IN (${sql.raw(typeList)})
        AND c.chunk_tsv @@ plainto_tsquery('english', ${query})
      ORDER BY rank_score DESC LIMIT ${poolSize}
    `),
  ]);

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
    );
    finalOrder = reranked.map((r) => ({ idx: r.index, score: r.relevanceScore }));
  } else {
    finalOrder = candidates
      .slice(0, totalLimit)
      .map((_, i) => ({ idx: i, score: candidates[i]!.rrfScore }));
  }

  // 5. Collect image IDs that need a JOIN
  const imageIds = new Set<string>();
  for (const { idx } of finalOrder) {
    const c = candidates[idx]!;
    if (c.chunk_type === 'image' && c.image_id) imageIds.add(c.image_id);
  }

  // Batch-fetch image metadata in one query if needed
  const imageMap = new Map<string, {
    storagePath: string | null; caption: string; tags: string[] | null; mimeType: string;
  }>();

  if (imageIds.size > 0) {
    const idList = [...imageIds].map((id) => `'${id}'`).join(',');
    const imgRows = await db.execute<{
      id: string; storage_path: string | null; caption: string;
      tags: string[] | null; mime_type: string;
    }>(sql`
      SELECT id, storage_path, caption, tags, mime_type
      FROM ${curriculumImages}
      WHERE id IN (${sql.raw(idList)})
    `);
    for (const r of imgRows.rows) {
      imageMap.set(r.id, {
        storagePath: r.storage_path, caption: r.caption,
        tags: r.tags, mimeType: r.mime_type,
      });
    }
  }

  // 6. Build final output
  const results: RetrievedChunk[] = [];
  const seen = new Set<string>();

  for (const { idx, score } of finalOrder) {
    const c = candidates[idx]!;
    const key = c.chunk_text.slice(0, 120);
    if (seen.has(key)) continue;
    seen.add(key);

    const chunk: RetrievedChunk = {
      chunkText:      c.chunk_text,
      chunkType:      c.chunk_type as RetrievedChunk['chunkType'],
      contentType:    c.content_type,
      sectionHeading: c.section_heading,
      strand:         c.strand,
      subStrand:      c.sub_strand,
      score,
    };

    if (c.chunk_type === 'image' && c.image_id) {
      const img = imageMap.get(c.image_id);
      if (img) {
        chunk.image = {
          imageId:     c.image_id,
          storagePath: img.storagePath,
          caption:     img.caption,
          tags:        img.tags,
          mimeType:    img.mimeType,
        };
      }
    }

    results.push(chunk);
  }

  return results;
}
