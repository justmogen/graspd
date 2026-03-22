import api from '@/lib/api-client';
import type {
  CreateSubjectBody,
  CreateTopicBody,
  DerivedSubtopic,
  ListTopicsParams,
  Subject,
  Topic,
  UpdateSubjectBody,
  UpdateTopicBody,
} from '../types/upload-contracts';

export async function createSubject(body: CreateSubjectBody): Promise<Subject> {
  const { data } = await api.post<Subject>('/admin/subjects', body);
  return data;
}

export async function listSubjects(): Promise<{ subjects: Subject[] }> {
  const { data } = await api.get<{ subjects: Subject[] }>('/admin/subjects');
  return data;
}

export async function updateSubject(subjectId: string, body: UpdateSubjectBody): Promise<Subject> {
  const { data } = await api.patch<Subject>(`/admin/subjects/${subjectId}`, body);
  return data;
}

export async function createTopic(body: CreateTopicBody): Promise<Topic> {
  const { data } = await api.post<Topic>('/admin/topics', body);
  return data;
}

export async function listTopics(params: ListTopicsParams = {}): Promise<{ topics: Topic[] }> {
  const { data } = await api.get<{ topics: Topic[] }>('/admin/topics', { params });
  return data;
}

export async function updateTopic(topicId: string, body: UpdateTopicBody): Promise<Topic> {
  const { data } = await api.patch<Topic>(`/admin/topics/${topicId}`, body);
  return data;
}

export async function listDerivedSubtopics(topicId: string): Promise<{ subtopics: DerivedSubtopic[] }> {
  const { data } = await api.get<{ subtopics: DerivedSubtopic[] }>(
    `/admin/topics/${topicId}/subtopics`,
  );
  return data;
}
