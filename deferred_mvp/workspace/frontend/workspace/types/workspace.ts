/**
 * Workspace type definitions
 *
 * Represents a user's workspace/project containing sources, notes, and AI chats.
 */

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  sourceCount: number;
  noteCount: number;
  chatCount: number;
}

export interface CreateWorkspacePayload {
  name: string;
  description?: string;
}

export interface UpdateWorkspacePayload {
  name?: string;
  description?: string;
}

export type SortOption = 'recent' | 'oldest' | 'alphabetical';
