/**
 * Query key factory keeps cache keys consistent and enables
 * targeted invalidation after mutations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  listLessonPlans,
  getLessonPlan,
  createLessonPlan,
  updateLessonPlan,
  deleteLessonPlan,
} from '@/lib/lesson-plan-api';
import type {
  LessonPlan,
  ListLessonPlansParams,
  CreateLessonPlanPayload,
  UpdateLessonPlanPayload,
} from '@/lib/lesson-plan-api';

//  Query key factory

export const lessonPlanKeys = {
  all: ['lesson-plans'] as const,
  lists: () => [...lessonPlanKeys.all, 'list'] as const,
  list: (params?: ListLessonPlansParams) => [...lessonPlanKeys.lists(), params] as const,
  details: () => [...lessonPlanKeys.all, 'detail'] as const,
  detail: (id: string) => [...lessonPlanKeys.details(), id] as const,
};

//  Queries
export function useLessonPlans(params?: ListLessonPlansParams) {
  return useQuery<LessonPlan[], Error>({
    queryKey: lessonPlanKeys.list(params),
    queryFn: () => listLessonPlans(params),
    staleTime: 2 * 60_000,
  });
}

export function useLessonPlan(id: string | undefined) {
  return useQuery<LessonPlan, Error>({
    queryKey: lessonPlanKeys.detail(id!),
    queryFn: () => getLessonPlan(id!),
    enabled: !!id,
    staleTime: 2 * 60_000,
  });
}

//  Mutations ─

export function useCreateLessonPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateLessonPlanPayload) => createLessonPlan(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: lessonPlanKeys.lists() });
    },
  });
}

export function useUpdateLessonPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateLessonPlanPayload }) =>
      updateLessonPlan(id, payload),
    onSuccess: (_data, { id }) => {
      void qc.invalidateQueries({ queryKey: lessonPlanKeys.lists() });
      void qc.invalidateQueries({ queryKey: lessonPlanKeys.detail(id) });
    },
  });
}

export function useDeleteLessonPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteLessonPlan(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: lessonPlanKeys.lists() });
    },
  });
}
