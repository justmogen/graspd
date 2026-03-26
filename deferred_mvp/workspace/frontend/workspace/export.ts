/**
 * Public API exports for workspace feature
 *
 * Use this as the single entry point when importing from the workspace feature.
 * Example: import { useWorkspaces, WorkspaceForm } from '@/features/workspace'
 */

// Hooks
export {
  useWorkspaces,
  useWorkspace,
  useCreateWorkspace,
  useUpdateWorkspace,
  useDeleteWorkspace,
  workspaceKeys,
} from './hooks/use-workspaces';

// Components
export { WorkspaceForm } from './components/workspace-form';
export { WorkspaceHeader } from './components/workspace-header';
export { RecentWorkspaces } from './components/recent-workspaces';
export { WorkspaceEmptyState } from './components/workspace-empty-state';

// Pages
export { WorkspaceDetailPage } from './pages/workspace-detail';
export { WorkspaceStudioPage } from './pages/workspace-studio';

// Studio Components
export { SourcesSidebar } from './pages/workspace-studio/sources-sidebar';
export { StudioChat } from './pages/workspace-studio/studio-chat';
export { StudioPanel, type StudioActionId } from './pages/workspace-studio/creative-canvas';

// Types
export type {
  Workspace,
  CreateWorkspacePayload,
  UpdateWorkspacePayload,
  SortOption,
} from './types/workspace';
export type { WorkspaceSource, ChatMessage } from './pages/workspace-studio/types';

// Utils
export {
  sortWorkspaces,
  formatRelativeTime,
  validateWorkspaceName,
  getTotalItemCount,
} from './utils';

// Main page (default export)
export { default } from './index';
