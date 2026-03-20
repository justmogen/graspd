/**
 * topics.controller.ts — Returns taxonomy topics + derived subtopics for
 * a given grade + subjectId.
 *
 * GET /api/rag/topics?grade=7&subjectId=<uuid>
 */

import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import db from '../../db/client.ts';
import { curriculumTopics, curriculumTopicSubtopics } from '../../db/schema.ts';
import { eq, and, asc } from 'drizzle-orm';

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
      res.status(400).json({
        error: 'Invalid query parameters',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { grade, subjectId, includeInactive } = parsed.data;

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
      .leftJoin(curriculumTopicSubtopics, eq(curriculumTopicSubtopics.topicId, curriculumTopics.id))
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

    res.json({
      grade,
      subjectId,
      topics: Array.from(topicMap.values()),
    });
  } catch (err) {
    next(err);
  }
}
