import { and, eq, type SQL } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumSubjects, curriculumTopics } from '../../db/schema.ts';
import { AppError } from '../../lib/AppError.ts';
import { ttlCache } from '../../lib/ttl-cache.ts';
import type {
  CreateSubjectBody,
  CreateTopicBody,
  ListTopicsQuery,
  UpdateSubjectBody,
  UpdateTopicBody,
} from './admin.types.ts';

const TAXONOMY_TTL_MS = 30_000;
const TAXONOMY_CACHE_PREFIX = 'taxonomy:';

function invalidateTaxonomyCache(): void {
  void ttlCache.deleteByPrefix(TAXONOMY_CACHE_PREFIX);
}

export async function createSubject(body: CreateSubjectBody) {
  const existingBySlug = await db.query.curriculumSubjects.findFirst({
    where: eq(curriculumSubjects.slug, body.slug),
    columns: { id: true },
  });

  if (existingBySlug) {
    throw AppError.conflict('A subject with this slug already exists.');
  }

  const [row] = await db
    .insert(curriculumSubjects)
    .values({
      name: body.name.trim(),
      slug: body.slug,
      sortOrder: body.sortOrder ?? 0,
    })
    .returning();

  void invalidateTaxonomyCache();

  return row;
}

export async function listSubjects() {
  const cacheKey = `${TAXONOMY_CACHE_PREFIX}subjects`;

  return ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
    return db.query.curriculumSubjects.findMany({
      orderBy: (subjects, { asc: qAsc }) => [qAsc(subjects.sortOrder), qAsc(subjects.name)],
    });
  });
}

export async function updateSubject(id: string, body: UpdateSubjectBody) {
  const [row] = await db
    .update(curriculumSubjects)
    .set({
      ...(body.name !== undefined ? { name: body.name.trim() } : {}),
      ...(body.slug !== undefined ? { slug: body.slug } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      updatedAt: new Date(),
    })
    .where(eq(curriculumSubjects.id, id))
    .returning();

  if (!row) throw AppError.notFound('Subject not found.');
  void invalidateTaxonomyCache();
  return row;
}

export async function createTopic(body: CreateTopicBody) {
  const subject = await db.query.curriculumSubjects.findFirst({
    where: eq(curriculumSubjects.id, body.subjectId),
    columns: { id: true },
  });
  if (!subject) throw AppError.badRequest('Invalid subjectId.');

  const existingTopic = await db.query.curriculumTopics.findFirst({
    where: and(
      eq(curriculumTopics.subjectId, body.subjectId),
      eq(curriculumTopics.grade, body.grade),
      eq(curriculumTopics.name, body.name.trim()),
    ),
    columns: { id: true },
  });

  if (existingTopic) {
    throw AppError.conflict('A topic with this name already exists for this subject and grade.');
  }

  const [row] = await db
    .insert(curriculumTopics)
    .values({
      subjectId: body.subjectId,
      grade: body.grade,
      name: body.name.trim(),
      sortOrder: body.sortOrder ?? 0,
    })
    .returning();

  void invalidateTaxonomyCache();

  return row;
}

export async function listTopics(q: ListTopicsQuery) {
  const conditions: SQL[] = [];
  if (q.subjectId) conditions.push(eq(curriculumTopics.subjectId, q.subjectId));
  if (q.grade) conditions.push(eq(curriculumTopics.grade, q.grade));
  const includeInactive = q.includeInactive === true || q.includeInactive === 'true';
  if (!includeInactive) conditions.push(eq(curriculumTopics.isActive, true));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const cacheKey = `${TAXONOMY_CACHE_PREFIX}topics:${q.subjectId ?? 'any'}:${q.grade ?? 'any'}:${includeInactive ? 'all' : 'active'}`;

  return ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
    return db.query.curriculumTopics.findMany({
      where,
      orderBy: (topics, { asc: qAsc }) => [qAsc(topics.sortOrder), qAsc(topics.name)],
    });
  });
}

export async function updateTopic(id: string, body: UpdateTopicBody) {
  const nextName = body.name?.trim();
  const [row] = await db
    .update(curriculumTopics)
    .set({
      ...(nextName !== undefined ? { name: nextName } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      updatedAt: new Date(),
    })
    .where(eq(curriculumTopics.id, id))
    .returning();

  if (!row) throw AppError.notFound('Topic not found.');
  void invalidateTaxonomyCache();
  return row;
}
