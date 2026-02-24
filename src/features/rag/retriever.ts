/**
 * retriever.ts
 *
 * Dynamic multi-source RAG retriever with image support.
 *
 * Given a student query + their profile (grade, subject), this module:
 *   1. Embeds the query via Cohere embed-multilingual-v3.0 (1024-dim).
 *   2. Runs a SINGLE pgvector cosine-similarity query with per-bucket ranking.
 *   3. LEFT JOINs `curriculum_images` so image metadata is fetched in one trip.
 *   4. Returns a ranked, merged context window of text + image chunks.
 *
 * Optimisation: uses a single SQL query with a window function (ROW_NUMBER
 * partitioned by content_type) instead of N sequential queries per bucket.
 * This reduces DB round-trips from 6+ to 1.
 */

import { embeddingModel } from './models.js';
import { embed } from 'ai';
import { sql } from 'drizzle-orm';
import db from '../../db/client.js';
import { curriculumChunks, curriculumImages } from '../../db/schema.js';

const BUCKET_TOP_K: Record<string, number> = {
  notes:              4,
  curriculum_design:  2,
  knec_exam:          3,
  knec_scoring_guide: 2,
  scheme_of_work:     1,
  lesson_plan:        1,
};

export interface RetrievalInput {
  query: string;
  grade: number;
  subject: string;
  contentTypes?: string[];
  totalLimit?: number;
}

export interface RetrievedChunk {
  chunkText:      string;
  chunkType:      'text' | 'image' | 'table';
  contentType:    string;
  sectionHeading: string | null;
  strand:         string | null;
  subStrand:      string | null;
  similarity:     number;
  /** Present only for image chunks */
  image?: {
    imageId:      string;
    storagePath:  string | null;
    caption:      string;
    tags:         string[] | null;
    mimeType:     string;
  };
}

// ─── Main export ─────────────────────────────────────────────────────────────

export async function retrieveContext(input: RetrievalInput): Promise<RetrievedChunk[]> {
  const {
    query,
    grade,
    subject,
    contentTypes = Object.keys(BUCKET_TOP_K),
    totalLimit   = 12,
  } = input;

  // 1. Embed the query
  const { embedding: queryEmbedding } = await embed({
    model: embeddingModel,
    value: query,
  });

  const embeddingLiteral = `[${queryEmbedding.join(',')}]`;

  // 2. Build per-bucket top-K limits as a SQL CASE expression
  //    ROW_NUMBER() OVER (PARTITION BY content_type ORDER BY similarity DESC)
  //    lets us get the top-K per bucket in ONE query instead of N queries.
  const bucketCases = contentTypes
    .map((ct) => `WHEN '${ct}' THEN ${BUCKET_TOP_K[ct] ?? 2}`)
    .join(' ');
  const contentTypeList = contentTypes.map((ct) => `'${ct}'`).join(',');

  // 3. Single query: vectorsearch + per-bucket ranking + LEFT JOIN images
  const rows = await db.execute<{
    chunk_text:      string;
    chunk_type:      string;
    content_type:    string;
    section_heading: string | null;
    strand:          string | null;
    sub_strand:      string | null;
    similarity:      number;
    image_id:        string | null;
    img_storage_path: string | null;
    img_caption:     string | null;
    img_tags:        string[] | null;
    img_mime_type:   string | null;
  }>(sql`
    WITH ranked AS (
      SELECT
        c.chunk_text,
        c.chunk_type,
        c.content_type,
        c.section_heading,
        c.strand,
        c.sub_strand,
        c.image_id,
        1 - (c.embedding <=> ${sql.raw(`'${embeddingLiteral}'::vector`)}) AS similarity,
        ROW_NUMBER() OVER (
          PARTITION BY c.content_type
          ORDER BY c.embedding <=> ${sql.raw(`'${embeddingLiteral}'::vector`)} ASC
        ) AS rn,
        CASE c.content_type ${sql.raw(bucketCases)} ELSE 2 END AS bucket_limit
      FROM ${curriculumChunks} c
      WHERE c.grade = ${grade}
        AND c.subject = ${subject}
        AND c.content_type IN (${sql.raw(contentTypeList)})
    )
    SELECT
      r.chunk_text,
      r.chunk_type,
      r.content_type,
      r.section_heading,
      r.strand,
      r.sub_strand,
      r.similarity,
      r.image_id,
      ci.storage_path  AS img_storage_path,
      ci.caption       AS img_caption,
      ci.tags          AS img_tags,
      ci.mime_type     AS img_mime_type
    FROM ranked r
    LEFT JOIN ${curriculumImages} ci ON r.image_id = ci.id
    WHERE r.rn <= r.bucket_limit
    ORDER BY r.similarity DESC
    LIMIT ${totalLimit + 5}
  `);

  // 4. Map to typed output + deduplicate
  const seen = new Set<string>();
  const results: RetrievedChunk[] = [];

  for (const row of rows.rows) {
    const key = row.chunk_text.slice(0, 120);
    if (seen.has(key)) continue;
    seen.add(key);

    const chunk: RetrievedChunk = {
      chunkText:      row.chunk_text,
      chunkType:      row.chunk_type as RetrievedChunk['chunkType'],
      contentType:    row.content_type,
      sectionHeading: row.section_heading,
      strand:         row.strand,
      subStrand:      row.sub_strand,
      similarity:     row.similarity,
    };

    if (row.chunk_type === 'image' && row.image_id && row.img_caption) {
      chunk.image = {
        imageId:     row.image_id,
        storagePath: row.img_storage_path,
        caption:     row.img_caption,
        tags:        row.img_tags,
        mimeType:    row.img_mime_type ?? 'image/png',
      };
    }

    results.push(chunk);
    if (results.length >= totalLimit) break;
  }

  return results;
}
