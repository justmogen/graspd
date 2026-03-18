/**
 * Route: /workspace/$workspaceId/ (index)
 *
 * Redirects to the studio sub-page when the workspace is accessed directly.
 */

import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/workspace/$workspaceId/')({
  beforeLoad: ({ params }: { params: { workspaceId: string } }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw redirect({
      to: '/workspace/$workspaceId/studio',
      params: { workspaceId: params.workspaceId },
    });
  },
});
