import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { sendValidationError } from '../../../lib/validation-error.ts';
import {
  getActiveSubjects,
  getTaxonomyByGrade,
  getTopicsByGradeAndSubject,
} from '../../../domains/curriculum/taxonomy.service.ts';

const TaxonomyQuerySchema = z.object({
  grade: z.coerce.number().int().min(4).max(10),
  includeInactive: z
    .union([z.literal('true'), z.literal('false'), z.boolean()])
    .transform((v) => v === true || v === 'true')
    .optional()
    .default(false),
});

const TopicsQuerySchema = z.object({
  grade: z.coerce.number().int().min(4).max(10),
  subjectId: z.string().uuid(),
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
    const subjects = await getTaxonomyByGrade(grade, includeInactive);

    res.json({ grade, subjects });
  } catch (err) {
    next(err);
  }
}

export async function getSubjects(_req: Request, res: Response, next: NextFunction) {
  try {
    const subjects = await getActiveSubjects();
    res.json({ subjects });
  } catch (err) {
    next(err);
  }
}

export async function getTopics(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = TopicsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid query parameters');
      return;
    }

    const { grade, subjectId, includeInactive } = parsed.data;
    const topics = await getTopicsByGradeAndSubject(grade, subjectId, includeInactive);

    res.json({ grade, subjectId, topics });
  } catch (err) {
    next(err);
  }
}
