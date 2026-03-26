import { eq, and, lt, desc } from 'drizzle-orm';
import db from '../../db/client.ts';
import { lessonPlans } from '../../db/lesson-plan.schema.ts';
import { AppError } from '../../lib/AppError.ts';
import type {
  CreateLessonPlanInput,
  UpdateLessonPlanInput,
  ListLessonPlansQuery,
} from './lesson-plan.schema.ts';

// ─── Create
export async function createLessonPlan(userId: string, data: CreateLessonPlanInput) {
  const [plan] = await db
    .insert(lessonPlans)
    .values({
      userId,
      title: data.title,
      subject: data.subject,
      grade: data.grade,
      durationMinutes: data.durationMinutes,
      resourcesNeeded: data.resourcesNeeded ?? null,
      status: data.status,
      planType: data.planType,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
    })
    .returning();

  if (!plan) throw new Error('Lesson plan insert returned no rows.');
  return plan;
}

// ─── Get single
export async function getLessonPlan(userId: string, id: string) {
  const [plan] = await db
    .select()
    .from(lessonPlans)
    .where(and(eq(lessonPlans.id, id), eq(lessonPlans.userId, userId)))
    .limit(1);

  if (!plan) throw AppError.notFound('Lesson plan not found.');
  return plan;
}

// ─── List (cursor-based pagination with optional filters)

export async function listLessonPlans(userId: string, query: ListLessonPlansQuery) {
  const conditions = [eq(lessonPlans.userId, userId)];

  if (query.subject) conditions.push(eq(lessonPlans.subject, query.subject));
  if (query.status) conditions.push(eq(lessonPlans.status, query.status));
  if (query.grade) conditions.push(eq(lessonPlans.grade, query.grade));

  if (query.cursor) {
    const [cursorRow] = await db
      .select({ createdAt: lessonPlans.createdAt })
      .from(lessonPlans)
      .where(eq(lessonPlans.id, query.cursor))
      .limit(1);

    if (cursorRow) {
      conditions.push(lt(lessonPlans.createdAt, cursorRow.createdAt));
    }
  }

  return db
    .select()
    .from(lessonPlans)
    .where(and(...conditions))
    .orderBy(desc(lessonPlans.createdAt))
    .limit(query.limit);
}

// ─── Update
export async function updateLessonPlan(userId: string, id: string, data: UpdateLessonPlanInput) {
  // Verify ownership before updating
  await getLessonPlan(userId, id);

  const patch: Partial<typeof lessonPlans.$inferInsert> = {};

  if (data.title !== undefined) patch.title = data.title;
  if (data.subject !== undefined) patch.subject = data.subject;
  if (data.grade !== undefined) patch.grade = data.grade;
  if (data.durationMinutes !== undefined) patch.durationMinutes = data.durationMinutes;
  if (data.resourcesNeeded !== undefined) patch.resourcesNeeded = data.resourcesNeeded;
  if (data.status !== undefined) patch.status = data.status;
  if (data.planType !== undefined) patch.planType = data.planType;
  if ('scheduledAt' in data) {
    patch.scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : null;
  }

  patch.updatedAt = new Date();

  const [updated] = await db
    .update(lessonPlans)
    .set(patch)
    .where(and(eq(lessonPlans.id, id), eq(lessonPlans.userId, userId)))
    .returning();

  return updated;
}

// ─── Delete──────
export async function deleteLessonPlan(userId: string, id: string) {
  // Verify ownership before deleting
  await getLessonPlan(userId, id);

  const [deleted] = await db
    .delete(lessonPlans)
    .where(and(eq(lessonPlans.id, id), eq(lessonPlans.userId, userId)))
    .returning();

  return deleted;
}
