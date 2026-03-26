import db from '../../db/client.ts';
import { learningAnalyticsEvents } from '../../db/analytics.schema.ts';
import type { AnalyticsIngestInput } from './analytics.schema.ts';

interface SaveAnalyticsEventsParams {
  userId: string;
  events: AnalyticsIngestInput['events'];
}

export async function saveAnalyticsEvents({ userId, events }: SaveAnalyticsEventsParams) {
  if (events.length === 0) return { accepted: 0 };

  const values = events.map((event) => ({
    userId,
    clientEventId: event.clientEventId,
    eventName: event.name,
    eventCategory: event.category,
    conversationId: event.conversationId ?? null,
    subjectId: event.subjectId ?? null,
    grade: event.grade ?? null,
    occurredAt: event.occurredAt ? new Date(event.occurredAt) : new Date(),
    payload: event.payload ?? {},
  }));

  const inserted = await db
    .insert(learningAnalyticsEvents)
    .values(values)
    .onConflictDoNothing({
      target: [learningAnalyticsEvents.userId, learningAnalyticsEvents.clientEventId],
    })
    .returning({ id: learningAnalyticsEvents.id });

  return {
    accepted: inserted.length,
  };
}
