/**
 * strand-context.controller.ts
 *
 * Returns strand-level metadata from the official curriculum design document
 * for a given grade, subject, and strand.
 *
 * In a well-formatted CBC curriculum_design PDF, each Strand (H1) contains
 * strand-level sections that appear BEFORE any sub-strand (H2). These include:
 *   - Core Competencies
 *   - Values
 *   - Pertinent and Contemporary Issues (PCI)
 *   - Links to Other Learning Areas
 *   - Suggested Assessment Rubric (sometimes per sub-strand, sometimes per strand)
 *
 * These chunks have:
 *   contentType = 'curriculum_design'
 *   strand      = <the H1 heading>
 *   subStrand   = NULL  ← they appear before any H2 in the document
 *   sectionHeading = 'Core Competencies' | 'Values' | etc.
 *
 * Two consumers:
 *   1. rag.controller.ts — fetches this in parallel with retrieval and injects
 *      it into the LLM system prompt so the AI knows the strand's intended
 *      competencies and rubric.
 *   2. Frontend — can call this endpoint directly to populate the right panel
 *      (Key Concepts / Strand Context panel) when a student selects a strand.
 *
 * GET /api/rag/strand-context?grade=7&subject=mathematics&strand=Numbers+%26+Algebra
 */

import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { eq, and, isNull } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumChunks } from '../../db/schema.ts';

// ─── Validation ───────────────────────────────────────────────────────────────
const SUBJECTS = [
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
] as const;

type SubjectEnum = (typeof SUBJECTS)[number];
const StrandContextQuerySchema = z.object({
  grade: z.coerce.number().int().min(4).max(10),
  subject: z.enum(SUBJECTS),
  // The exact strand label as returned by /api/rag/topics (e.g. "Numbers & Algebra")
  strand: z.string().min(1).max(300),
});

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StrandSection {
  heading: string | null;
  content: string;
}

export interface StrandContextResponse {
  strand: string;
  grade: number;
  subject: string;
  sections: StrandSection[];
}

// ─── Handler ──────────────────────────────────────────────────────────────────

export async function getStrandContext(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = StrandContextQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid query parameters',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { grade, subject, strand } = parsed.data;

    // Fetch all strand-level chunks from curriculum_design for this strand.
    // subStrand IS NULL means the chunk belongs to the strand introduction
    // (core competencies, values, PCI, rubric, links) — not to any sub-strand.
    const rows = await db
      .select({
        sectionHeading: curriculumChunks.sectionHeading,
        chunkText: curriculumChunks.chunkText,
        chunkIndex: curriculumChunks.chunkIndex,
      })
      .from(curriculumChunks)
      .where(
        and(
          eq(curriculumChunks.contentType, 'curriculum_design'),
          eq(curriculumChunks.grade, grade),
          eq(curriculumChunks.subject, subject),
          eq(curriculumChunks.strand, strand),
          isNull(curriculumChunks.subStrand),
        ),
      )
      .orderBy(curriculumChunks.chunkIndex);

    // Group consecutive chunks under the same sectionHeading into one section.
    // Multiple chunks can share a heading if the original section was large
    // enough to be split by the chunker.
    const sectionMap = new Map<string, string[]>();
    for (const row of rows) {
      const key = row.sectionHeading ?? '__intro__';
      const existing = sectionMap.get(key);
      if (existing) {
        existing.push(row.chunkText);
      } else {
        sectionMap.set(key, [row.chunkText]);
      }
    }

    const sections: StrandSection[] = Array.from(sectionMap.entries()).map(([key, texts]) => ({
      heading: key === '__intro__' ? null : key,
      content: texts.join('\n\n'),
    }));

    const response: StrandContextResponse = { strand, grade, subject, sections };
    res.json(response);
  } catch (err) {
    next(err);
  }
}

// ─── Helper for internal use by rag.controller ────────────────────────────────

/**
 * Fetches strand context sections directly (no HTTP round-trip).
 * Called by rag.controller.ts in parallel with retrieval when the
 * client supplies a strandLabel in the /ask request body.
 */
export async function fetchStrandContext(
  grade: number,
  subject: SubjectEnum,
  strand: string,
): Promise<StrandSection[]> {
  const rows = await db
    .select({
      sectionHeading: curriculumChunks.sectionHeading,
      chunkText: curriculumChunks.chunkText,
      chunkIndex: curriculumChunks.chunkIndex,
    })
    .from(curriculumChunks)
    .where(
      and(
        eq(curriculumChunks.contentType, 'curriculum_design'),
        eq(curriculumChunks.grade, grade),
        eq(curriculumChunks.subject, subject),
        eq(curriculumChunks.strand, strand),
        isNull(curriculumChunks.subStrand),
      ),
    )
    .orderBy(curriculumChunks.chunkIndex);

  const sectionMap = new Map<string, string[]>();
  for (const row of rows) {
    const key = row.sectionHeading ?? '__intro__';
    const existing = sectionMap.get(key);
    if (existing) {
      existing.push(row.chunkText);
    } else {
      sectionMap.set(key, [row.chunkText]);
    }
  }

  return Array.from(sectionMap.entries()).map(([key, texts]) => ({
    heading: key === '__intro__' ? null : key,
    content: texts.join('\n\n'),
  }));
}
