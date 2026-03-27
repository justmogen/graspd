/**
 * Route: /workspace/$workspaceId/studio
 *
 * Workspace studio/editor page where users work with sources, chat, and creative canvas.
 */

import { createFileRoute } from '@tanstack/react-router';
import { requireProfile } from '@/lib/auth-guard';
import { WorkspaceStudioPage } from '@/features/workspace/pages/workspace-studio';

export const Route = createFileRoute('/workspace/$workspaceId/studio')({
  beforeLoad: requireProfile,
  component: WorkspaceStudioPage,
});
