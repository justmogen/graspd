/**
 * Shared types for the Lesson Plan / Study Planner feature.
 */

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type CalendarViewMode = 'week' | 'month';

/** A lesson plan placed on the weekly calendar. */
export interface ScheduledSession {
  id: string;
  lessonPlanId: string;
  subject: string;
  title: string;
  scheduledAt: string | null; // ISO timestamp
  dayIndex: number; // 0 = Mon, 6 = Sun — computed from scheduledAt vs current week
  durationMinutes: number;
  status: 'active' | 'completed';
  planType: 'tutoring' | 'quickfire' | 'exam' | 'general';
}
