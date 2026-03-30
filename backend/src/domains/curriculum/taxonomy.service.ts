import { and, asc, eq } from 'drizzle-orm';
import { db } from '../../platform/index.ts';
import { curriculumTopics } from '../../db/schema.ts';
import { ttlCache } from '../../lib/ttl-cache.ts';

const TAXONOMY_TTL_MS = 30_000;

export async function getTaxonomyByGrade(grade: number, includeInactive = false) {
  const cacheKey = `taxonomy:domain-taxonomy:${grade}:${includeInactive ? 'all' : 'active'}`;

  return ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
    return db.query.curriculumSubjects.findMany({
      where: (subjects, operators) => operators.eq(subjects.isActive, true),
      columns: {
        id: true,
        slug: true,
        name: true,
        sortOrder: true,
      },
      with: {
        topics: {
          where: and(
            eq(curriculumTopics.grade, grade),
            ...(includeInactive ? [] : [eq(curriculumTopics.isActive, true)]),
          ),
          columns: {
            id: true,
            name: true,
            sortOrder: true,
            isActive: true,
          },
          orderBy: [asc(curriculumTopics.sortOrder), asc(curriculumTopics.name)],
        },
      },
      orderBy: (subjects, operators) => [
        operators.asc(subjects.sortOrder),
        operators.asc(subjects.name),
      ],
    });
  });
}

export async function getActiveSubjects() {
  const cacheKey = 'taxonomy:domain-subjects:active';

  return ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
    return db.query.curriculumSubjects.findMany({
      where: (subjects, operators) => operators.eq(subjects.isActive, true),
      columns: {
        id: true,
        slug: true,
        name: true,
        sortOrder: true,
      },
      orderBy: (subjects, operators) => [
        operators.asc(subjects.sortOrder),
        operators.asc(subjects.name),
      ],
    });
  });
}

export async function getTopicsByGradeAndSubject(
  grade: number,
  subjectId: string,
  includeInactive = false,
) {
  const cacheKey = `taxonomy:domain-topics:${grade}:${subjectId}:${includeInactive ? 'all' : 'active'}`;

  return ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
    return db.query.curriculumTopics.findMany({
      where: and(
        eq(curriculumTopics.grade, grade),
        eq(curriculumTopics.subjectId, subjectId),
        ...(includeInactive ? [] : [eq(curriculumTopics.isActive, true)]),
      ),
      columns: {
        id: true,
        name: true,
        sortOrder: true,
        isActive: true,
      },
      orderBy: [asc(curriculumTopics.sortOrder), asc(curriculumTopics.name)],
    });
  });
}
