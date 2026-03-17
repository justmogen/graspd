/**
 * Route: /workspace
 *
 * Main workspace hub page with create form and recent workspaces.
 */

import { createFileRoute } from '@tanstack/react-router';
import { requireProfile } from '@/lib/auth-guard';
import WorkspacePage from '@/features/workspace';

export const Route = createFileRoute('/workspace/')({
  beforeLoad: requireProfile,
  component: WorkspacePage,
});
