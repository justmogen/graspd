/**
 * topics.controller.ts — Returns distinct strands & sub-strands
 * for a given grade + subject, sourced from curriculum_chunks.
 *
 * GET /api/rag/topics?grade=7&subject=mathematics
 *
 * Response shape:
 * {
 *   grade: 7,
 *   subject: "mathematics",
 *   strands: [
 *     { id: "numbers", label: "Numbers", subStrands: [
 *       { id: "prime-factorization", label: "Prime Factorization" },
 *       ...
 *     ]},
 *     ...
 *   ]
 * }
 *
 * The data comes from whatever documents have been ingested —
 * no hardcoded topic tree. If no documents exist for a grade/subject,
 * strands will be an empty array.
 */

import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import db from '../../db/client.js';
import { curriculumChunks } from '../../db/schema.js';
import { eq, and, isNotNull } from 'drizzle-orm';

const TopicsQuerySchema = z.object({
  grade: z.coerce.number().int().min(4).max(10),
  subject: z.enum([
    'mathematics',
    'english',
    'kiswahili',
    'integrated_science',
    'social_studies',
    'agriculture_and_nutrition',
    'creative_arts_and_sports',
    'pre_technical_studies',
    'cre',
    'ire',
    'hre',
    'general',
  ]),
});

/**
 * Slugify a strand/sub-strand name into a URL-safe id.
 * "Prime Factorization" → "prime-factorization"
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function getTopics(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = TopicsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid query parameters',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { grade, subject } = parsed.data;

    // Query distinct strand + sub_strand combinations from ingested chunks
    const rows = await db
      .selectDistinct({
        strand: curriculumChunks.strand,
        subStrand: curriculumChunks.subStrand,
      })
      .from(curriculumChunks)
      .where(
        and(
          eq(curriculumChunks.grade, grade),
          eq(curriculumChunks.subject, subject),
          isNotNull(curriculumChunks.strand),
          isNotNull(curriculumChunks.subStrand),
        ),
      )
      .orderBy(curriculumChunks.strand, curriculumChunks.subStrand);

    // Group into strands → sub-strands
    const strandMap = new Map<
      string,
      { id: string; label: string; subStrands: { id: string; label: string }[] }
    >();

    for (const row of rows) {
      if (!row.strand || !row.subStrand) continue;

      const strandId = slugify(row.strand);

      if (!strandMap.has(strandId)) {
        strandMap.set(strandId, {
          id: strandId,
          label: row.strand,
          subStrands: [],
        });
      }

      const strand = strandMap.get(strandId)!;
      const subId = slugify(row.subStrand);

      // Avoid duplicates (different chunk rows can have the same sub-strand)
      if (!strand.subStrands.some((s) => s.id === subId)) {
        strand.subStrands.push({ id: subId, label: row.subStrand });
      }
    }

    res.json({
      grade,
      subject,
      strands: Array.from(strandMap.values()),
    });
  } catch (err) {
    next(err);
  }
}
