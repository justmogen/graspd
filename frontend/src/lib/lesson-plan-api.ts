/**
 * HTTP wrappers for /api/lesson-plans endpoints.
 */

import api from './api-client';

export type LessonPlanSubject =
  | 'mathematics'
  | 'english'
  | 'kiswahili'
  | 'integrated_science'
  | 'social_studies'
  | 'agriculture_and_nutrition'
  | 'creative_arts_and_sports'
  | 'pre_technical_studies'
  | 'cre'
  | 'ire'
  | 'hre'
  | 'general';

export type LessonPlanStatus = 'active' | 'completed';
export type LessonPlanType = 'tutoring' | 'quickfire' | 'exam' | 'general';

export interface LessonPlan {
  id: string;
  userId: string;
  title: string;
  subject: LessonPlanSubject;
  grade: number;
  durationMinutes: number;
  resourcesNeeded: string[] | null;
  status: LessonPlanStatus;
  planType: LessonPlanType;
  scheduledAt: string | null; // UTC ISO timestamp
  createdAt: string;
  updatedAt: string;
}

export interface CreateLessonPlanPayload {
  title: string;
  subject: LessonPlanSubject;
  grade: number;
  durationMinutes?: number;
  resourcesNeeded?: string[];
  status?: LessonPlanStatus;
  planType?: LessonPlanType;
  scheduledAt?: string | null;
}

export type UpdateLessonPlanPayload = Partial<CreateLessonPlanPayload>;

export interface ListLessonPlansParams {
  limit?: number;
  cursor?: string;
  subject?: LessonPlanSubject;
  status?: LessonPlanStatus;
  grade?: number;
}

export async function createLessonPlan(payload: CreateLessonPlanPayload): Promise<LessonPlan> {
  const { data } = await api.post<LessonPlan>('/lesson-plans', payload);
  return data;
}

export async function listLessonPlans(params?: ListLessonPlansParams): Promise<LessonPlan[]> {
  const { data } = await api.get<LessonPlan[]>('/lesson-plans', { params });
  return data;
}

export async function getLessonPlan(id: string): Promise<LessonPlan> {
  const { data } = await api.get<LessonPlan>(`/lesson-plans/${id}`);
  return data;
}

export async function updateLessonPlan(
  id: string,
  payload: UpdateLessonPlanPayload,
): Promise<LessonPlan> {
  const { data } = await api.patch<LessonPlan>(`/lesson-plans/${id}`, payload);
  return data;
}

export async function deleteLessonPlan(id: string): Promise<void> {
  await api.delete(`/lesson-plans/${id}`);
}
