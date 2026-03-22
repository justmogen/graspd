import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createSubject,
  createTopic,
  listDerivedSubtopics,
  listSubjects,
  listTopics,
  updateSubject,
  updateTopic,
} from '../api/adminTaxonomy.api';
import type {
  CreateSubjectBody,
  CreateTopicBody,
  ListTopicsParams,
  UpdateSubjectBody,
  UpdateTopicBody,
} from '../types/upload-contracts';
import { ragKeys } from '@/features/tutoring/hooks/use-topics';

export const adminTaxonomyKeys = {
  all: ['admin-taxonomy'] as const,
  subjects: () => [...adminTaxonomyKeys.all, 'subjects'] as const,
  topics: (params: ListTopicsParams = {}) => [...adminTaxonomyKeys.all, 'topics', params] as const,
  subtopics: (topicId: string) => [...adminTaxonomyKeys.all, 'subtopics', topicId] as const,
};

export function useAdminSubjects() {
  return useQuery({
    queryKey: adminTaxonomyKeys.subjects(),
    queryFn: async () => {
      const res = await listSubjects();
      return res.subjects;
    },
    staleTime: 30_000,
  });
}

export function useAdminTopics(params: ListTopicsParams = {}) {
  return useQuery({
    queryKey: adminTaxonomyKeys.topics(params),
    queryFn: async () => {
      const res = await listTopics(params);
      return res.topics;
    },
    staleTime: 30_000,
  });
}

export function useAdminDerivedSubtopics(topicId: string | null) {
  return useQuery({
    queryKey: adminTaxonomyKeys.subtopics(topicId ?? ''),
    queryFn: async () => {
      const res = await listDerivedSubtopics(topicId!);
      return res.subtopics;
    },
    enabled: !!topicId,
    staleTime: 30_000,
  });
}

export function useCreateSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateSubjectBody) => createSubject(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminTaxonomyKeys.subjects() });
      void qc.invalidateQueries({ queryKey: adminTaxonomyKeys.all });
      void qc.invalidateQueries({ queryKey: ragKeys.all });
    },
  });
}

export function useUpdateSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ subjectId, body }: { subjectId: string; body: UpdateSubjectBody }) =>
      updateSubject(subjectId, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminTaxonomyKeys.subjects() });
      void qc.invalidateQueries({ queryKey: adminTaxonomyKeys.all });
      void qc.invalidateQueries({ queryKey: ragKeys.all });
    },
  });
}

export function useCreateTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTopicBody) => createTopic(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminTaxonomyKeys.topics() });
      void qc.invalidateQueries({ queryKey: adminTaxonomyKeys.all });
      void qc.invalidateQueries({ queryKey: ragKeys.all });
    },
  });
}

export function useUpdateTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ topicId, body }: { topicId: string; body: UpdateTopicBody }) =>
      updateTopic(topicId, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminTaxonomyKeys.topics() });
      void qc.invalidateQueries({ queryKey: adminTaxonomyKeys.all });
      void qc.invalidateQueries({ queryKey: ragKeys.all });
    },
  });
}
