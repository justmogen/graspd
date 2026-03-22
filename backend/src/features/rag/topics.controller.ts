/**
 * topics.controller.ts — Returns taxonomy topics + derived subtopics for
 * a given grade + subjectId.
 *
 * GET /api/rag/topics?grade=7&subjectId=<uuid>
 */

import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import db from '../../db/client.ts';
import { curriculumSubjects, curriculumTopics, curriculumTopicSubtopics } from '../../db/schema.ts';
import { eq, and, asc } from 'drizzle-orm';
import { ttlCache } from '../../lib/ttl-cache.ts';
import { sendValidationError } from '../../lib/validation-error.ts';

const TAXONOMY_TTL_MS = 30_000;

const TaxonomyQuerySchema = z.object({
  grade: z.coerce.number().int().min(4).max(10),
  includeInactive: z
    .union([z.literal('true'), z.literal('false'), z.boolean()])
    .transform((v) => v === true || v === 'true')
    .optional()
    .default(false),
});

export async function getTaxonomy(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = TaxonomyQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid query parameters');
      return;
    }

    const { grade, includeInactive } = parsed.data;
    const cacheKey = `taxonomy:rag-taxonomy:${grade}:${includeInactive ? 'all' : 'active'}`;

    const subjects = await ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
      const subjectRows = await db
        .select({
          id: curriculumSubjects.id,
          slug: curriculumSubjects.slug,
          name: curriculumSubjects.name,
          sortOrder: curriculumSubjects.sortOrder,
        })
        .from(curriculumSubjects)
        .where(eq(curriculumSubjects.isActive, true))
        .orderBy(asc(curriculumSubjects.sortOrder), asc(curriculumSubjects.name));

      const topicRows = await db
        .select({
          subjectId: curriculumTopics.subjectId,
          topicId: curriculumTopics.id,
          topicName: curriculumTopics.name,
          topicSortOrder: curriculumTopics.sortOrder,
          topicIsActive: curriculumTopics.isActive,
          subtopicId: curriculumTopicSubtopics.id,
          subtopicName: curriculumTopicSubtopics.name,
          subtopicNormalizedLabel: curriculumTopicSubtopics.normalizedLabel,
        })
        .from(curriculumTopics)
        .leftJoin(
          curriculumTopicSubtopics,
          eq(curriculumTopicSubtopics.topicId, curriculumTopics.id),
        )
        .where(
          and(
            eq(curriculumTopics.grade, grade),
            ...(includeInactive ? [] : [eq(curriculumTopics.isActive, true)]),
          ),
        )
        .orderBy(
          asc(curriculumTopics.subjectId),
          asc(curriculumTopics.sortOrder),
          asc(curriculumTopics.name),
          asc(curriculumTopicSubtopics.normalizedLabel),
        );

      const topicsBySubject = new Map<
        string,
        Map<
          string,
          {
            id: string;
            name: string;
            sortOrder: number;
            isActive: boolean;
            subtopics: Array<{ id: string; name: string; normalizedLabel: string }>;
          }
        >
      >();

      for (const row of topicRows) {
        if (!topicsBySubject.has(row.subjectId)) {
          topicsBySubject.set(row.subjectId, new Map());
        }

        const topicMap = topicsBySubject.get(row.subjectId)!;
        if (!topicMap.has(row.topicId)) {
          topicMap.set(row.topicId, {
            id: row.topicId,
            name: row.topicName,
            sortOrder: row.topicSortOrder,
            isActive: row.topicIsActive,
            subtopics: [],
          });
        }

        if (row.subtopicId && row.subtopicName && row.subtopicNormalizedLabel) {
          topicMap.get(row.topicId)!.subtopics.push({
            id: row.subtopicId,
            name: row.subtopicName,
            normalizedLabel: row.subtopicNormalizedLabel,
          });
        }
      }

      return subjectRows.map((subject) => ({
        ...subject,
        topics: Array.from(topicsBySubject.get(subject.id)?.values() ?? []),
      }));
    });

    res.json({ grade, subjects });
  } catch (err) {
    next(err);
  }
}

export async function getSubjects(_req: Request, res: Response, next: NextFunction) {
  try {
    const cacheKey = 'taxonomy:rag-subjects:active';
    const subjects = await ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
      return db
        .select({
          id: curriculumSubjects.id,
          slug: curriculumSubjects.slug,
          name: curriculumSubjects.name,
          sortOrder: curriculumSubjects.sortOrder,
        })
        .from(curriculumSubjects)
        .where(eq(curriculumSubjects.isActive, true))
        .orderBy(asc(curriculumSubjects.sortOrder), asc(curriculumSubjects.name));
    });

    res.json({ subjects });
  } catch (err) {
    next(err);
  }
}

const TopicsQuerySchema = z.object({
  grade: z.coerce.number().int().min(4).max(10),
  subjectId: z.string().uuid(),
  includeInactive: z
    .union([z.literal('true'), z.literal('false'), z.boolean()])
    .transform((v) => v === true || v === 'true')
    .optional()
    .default(false),
});

export async function getTopics(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = TopicsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid query parameters');
      return;
    }

    const { grade, subjectId, includeInactive } = parsed.data;

    const cacheKey = `taxonomy:rag-topics:${grade}:${subjectId}:${includeInactive ? 'all' : 'active'}`;
    const topics = await ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
      const rows = await db
        .select({
          topicId: curriculumTopics.id,
          topicName: curriculumTopics.name,
          topicSortOrder: curriculumTopics.sortOrder,
          topicIsActive: curriculumTopics.isActive,
          subtopicId: curriculumTopicSubtopics.id,
          subtopicName: curriculumTopicSubtopics.name,
          subtopicNormalizedLabel: curriculumTopicSubtopics.normalizedLabel,
        })
        .from(curriculumTopics)
        .leftJoin(
          curriculumTopicSubtopics,
          eq(curriculumTopicSubtopics.topicId, curriculumTopics.id),
        )
        .where(
          and(
            eq(curriculumTopics.grade, grade),
            eq(curriculumTopics.subjectId, subjectId),
            ...(includeInactive ? [] : [eq(curriculumTopics.isActive, true)]),
          ),
        )
        .orderBy(
          asc(curriculumTopics.sortOrder),
          asc(curriculumTopics.name),
          asc(curriculumTopicSubtopics.normalizedLabel),
        );

      const topicMap = new Map<
        string,
        {
          id: string;
          name: string;
          sortOrder: number;
          isActive: boolean;
          subtopics: Array<{ id: string; name: string; normalizedLabel: string }>;
        }
      >();

      for (const row of rows) {
        if (!topicMap.has(row.topicId)) {
          topicMap.set(row.topicId, {
            id: row.topicId,
            name: row.topicName,
            sortOrder: row.topicSortOrder,
            isActive: row.topicIsActive,
            subtopics: [],
          });
        }

        if (row.subtopicId && row.subtopicName && row.subtopicNormalizedLabel) {
          topicMap.get(row.topicId)!.subtopics.push({
            id: row.subtopicId,
            name: row.subtopicName,
            normalizedLabel: row.subtopicNormalizedLabel,
          });
        }
      }

      return Array.from(topicMap.values());
    });

    res.json({
      grade,
      subjectId,
      topics,
    });
  } catch (err) {
    next(err);
  }
}
