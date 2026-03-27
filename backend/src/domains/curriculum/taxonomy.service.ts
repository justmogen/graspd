import { and, asc, eq } from 'drizzle-orm';
import db from '../../platform/db/client.ts';
import { curriculumSubjects, curriculumTopics } from '../../db/schema.ts';
import { ttlCache } from '../../lib/ttl-cache.ts';

const TAXONOMY_TTL_MS = 30_000;

export async function getTaxonomyByGrade(grade: number, includeInactive = false) {
  const cacheKey = `taxonomy:domain-taxonomy:${grade}:${includeInactive ? 'all' : 'active'}`;

  return ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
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
      })
      .from(curriculumTopics)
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
      );

    const topicsBySubject = new Map<
      string,
      Map<string, { id: string; name: string; sortOrder: number; isActive: boolean }>
    >();

    for (const row of topicRows) {
      if (!topicsBySubject.has(row.subjectId)) topicsBySubject.set(row.subjectId, new Map());
      const subjectTopics = topicsBySubject.get(row.subjectId)!;
      if (!subjectTopics.has(row.topicId)) {
        subjectTopics.set(row.topicId, {
          id: row.topicId,
          name: row.topicName,
          sortOrder: row.topicSortOrder,
          isActive: row.topicIsActive,
        });
      }
    }

    return subjectRows.map((subject) => ({
      ...subject,
      topics: Array.from(topicsBySubject.get(subject.id)?.values() ?? []),
    }));
  });
}

export async function getActiveSubjects() {
  const cacheKey = 'taxonomy:domain-subjects:active';

  return ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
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
}

export async function getTopicsByGradeAndSubject(
  grade: number,
  subjectId: string,
  includeInactive = false,
) {
  const cacheKey = `taxonomy:domain-topics:${grade}:${subjectId}:${includeInactive ? 'all' : 'active'}`;

  return ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
    const rows = await db
      .select({
        topicId: curriculumTopics.id,
        topicName: curriculumTopics.name,
        topicSortOrder: curriculumTopics.sortOrder,
        topicIsActive: curriculumTopics.isActive,
      })
      .from(curriculumTopics)
      .where(
        and(
          eq(curriculumTopics.grade, grade),
          eq(curriculumTopics.subjectId, subjectId),
          ...(includeInactive ? [] : [eq(curriculumTopics.isActive, true)]),
        ),
      )
      .orderBy(asc(curriculumTopics.sortOrder), asc(curriculumTopics.name));

    const deduped = new Map<
      string,
      { id: string; name: string; sortOrder: number; isActive: boolean }
    >();
    for (const row of rows) {
      if (!deduped.has(row.topicId)) {
        deduped.set(row.topicId, {
          id: row.topicId,
          name: row.topicName,
          sortOrder: row.topicSortOrder,
          isActive: row.topicIsActive,
        });
      }
    }

    return Array.from(deduped.values());
  });
}
