import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import {
  CreateLessonPlanSchema,
  UpdateLessonPlanSchema,
  ListLessonPlansQuerySchema,
} from './lesson-plan.schema.ts';
import * as service from './lesson-plan.service.ts';

// POST /api/lesson-plans — create a new lesson plan
export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = CreateLessonPlanSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { userId } = getAuth(req);
    const plan = await service.createLessonPlan(userId, parsed.data);
    res.status(201).json(plan);
  } catch (err) {
    next(err);
  }
}

// GET /api/lesson-plans — list user's lesson plans with pagination
export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = ListLessonPlansQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { userId } = getAuth(req);
    const plans = await service.listLessonPlans(userId, parsed.data);
    res.json(plans);
  } catch (err) {
    next(err);
  }
}

// GET /api/lesson-plans/:id — get a single lesson plan
export async function getOne(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    const plan = await service.getLessonPlan(userId, req.params.id);
    res.json(plan);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/lesson-plans/:id — partial update
export async function update(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const parsed = UpdateLessonPlanSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { userId } = getAuth(req);
    const plan = await service.updateLessonPlan(userId, req.params.id, parsed.data);
    res.json(plan);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/lesson-plans/:id — delete a lesson plan
export async function remove(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    await service.deleteLessonPlan(userId, req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
