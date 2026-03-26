/**
 * use-workspaces.ts — TanStack Query hooks for workspace operations
 *
 * Provides efficient caching, automatic refetching, and consistent invalidation.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as workspaceApi from '@/lib/workspace-api';
import type {
  Workspace,
  CreateWorkspacePayload,
  UpdateWorkspacePayload,
} from '@/lib/workspace-api';

// ─── Query key factory ────────────────────────────────────────────────────────
// Centralized to ensure consistent cache invalidation across all hooks.

export const workspaceKeys = {
  all: () => ['workspaces'] as const,
  list: () => ['workspaces', 'list'] as const,
  detail: (id: string) => ['workspaces', 'detail', id] as const,
} as const;

// ─── useWorkspaces (list all) ─────────────────────────────────────────────────

export function useWorkspaces() {
  return useQuery<Workspace[], Error>({
    queryKey: workspaceKeys.list(),
    queryFn: workspaceApi.listWorkspaces,
    staleTime: 60_000, // 1 minute
  });
}

// ─── useWorkspace (single) ────────────────────────────────────────────────────

export function useWorkspace(id: string) {
  return useQuery<Workspace, Error>({
    queryKey: workspaceKeys.detail(id),
    queryFn: () => workspaceApi.getWorkspace(id),
    staleTime: 60_000,
  });
}

// ─── useCreateWorkspace ───────────────────────────────────────────────────────

export function useCreateWorkspace() {
  const queryClient = useQueryClient();

  return useMutation<Workspace, Error, CreateWorkspacePayload>({
    mutationFn: workspaceApi.createWorkspace,
    onSuccess: (workspace) => {
      // Invalidate the list to refetch with new workspace
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.list() });
      // Cache the new workspace detail
      queryClient.setQueryData(workspaceKeys.detail(workspace.id), workspace);
    },
  });
}

// ─── useUpdateWorkspace ───────────────────────────────────────────────────────

export function useUpdateWorkspace() {
  const queryClient = useQueryClient();

  return useMutation<Workspace, Error, { id: string; payload: UpdateWorkspacePayload }>({
    mutationFn: ({ id, payload }) => workspaceApi.updateWorkspace(id, payload),
    onSuccess: (workspace) => {
      // Update the detail cache
      queryClient.setQueryData(workspaceKeys.detail(workspace.id), workspace);
      // Invalidate the list for consistency
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.list() });
    },
  });
}

// ─── useDeleteWorkspace ───────────────────────────────────────────────────────

export function useDeleteWorkspace() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: workspaceApi.deleteWorkspace,
    onSuccess: (_data, id) => {
      // Remove from detail cache
      queryClient.removeQueries({ queryKey: workspaceKeys.detail(id) });
      // Refetch the list
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.list() });
    },
  });
}
