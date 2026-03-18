/**
 * workspace-api.ts — HTTP client for workspace endpoints
 *
 * Handles all workspace CRUD operations with automatic Supabase token injection.
 */

import api from '@/lib/api-client';
import type {
  Workspace,
  CreateWorkspacePayload,
  UpdateWorkspacePayload,
} from '@/features/workspace/types/workspace';

const ENDPOINT = '/workspaces';

// ── Workspace shape returned by the source/message endpoints ──────────────────

export interface ApiSource {
  id: string;
  workspaceId: string;
  name: string;
  type: 'pdf' | 'article' | 'code' | 'other';
  addedAt: string;
}

export interface ApiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sourceReferences: string[];
  timestamp: string;
}

// ── Workspace CRUD ─────────────────────────────────────────────────────────────

export async function listWorkspaces(): Promise<Workspace[]> {
  const response = await api.get<Workspace[]>(ENDPOINT);
  return response.data;
}

export async function getWorkspace(id: string): Promise<Workspace> {
  const response = await api.get<Workspace>(`${ENDPOINT}/${id}`);
  return response.data;
}

export async function createWorkspace(payload: CreateWorkspacePayload): Promise<Workspace> {
  const response = await api.post<Workspace>(ENDPOINT, payload);
  return response.data;
}

export async function updateWorkspace(
  id: string,
  payload: UpdateWorkspacePayload,
): Promise<Workspace> {
  const response = await api.put<Workspace>(`${ENDPOINT}/${id}`, payload);
  return response.data;
}

export async function deleteWorkspace(id: string): Promise<void> {
  await api.delete(`${ENDPOINT}/${id}`);
}

// ── Sources ────────────────────────────────────────────────────────────────────

export async function listWorkspaceSources(workspaceId: string): Promise<ApiSource[]> {
  const response = await api.get<ApiSource[]>(`${ENDPOINT}/${workspaceId}/sources`);
  return response.data;
}

export async function uploadWorkspaceSource(workspaceId: string, file: File): Promise<ApiSource> {
  const form = new FormData();
  form.append('file', file);
  const response = await api.post<ApiSource>(`${ENDPOINT}/${workspaceId}/sources`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function deleteWorkspaceSource(workspaceId: string, sourceId: string): Promise<void> {
  await api.delete(`${ENDPOINT}/${workspaceId}/sources/${sourceId}`);
}

// ── Chat messages ──────────────────────────────────────────────────────────────

export async function listWorkspaceChatMessages(workspaceId: string): Promise<ApiMessage[]> {
  const response = await api.get<ApiMessage[]>(`${ENDPOINT}/${workspaceId}/messages`);
  return response.data;
}

export type { CreateWorkspacePayload, UpdateWorkspacePayload, Workspace };
