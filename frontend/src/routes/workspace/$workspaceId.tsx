/**
 * Route: /workspace/$workspaceId (layout)
 *
 * Layout route that wraps all workspace sub-pages.
 * Auth guard only — redirect to studio is handled by the index child route.
 */

import { createFileRoute } from '@tanstack/react-router';
import { requireProfile } from '@/lib/auth-guard';

export const Route = createFileRoute('/workspace/$workspaceId')({
  beforeLoad: requireProfile,
});
