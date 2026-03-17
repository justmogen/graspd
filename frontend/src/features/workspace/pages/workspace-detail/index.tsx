/**
 * Workspace Detail Page
 * Shows workspace overview, stats, and management options
 */

import { useParams, useNavigate } from '@tanstack/react-router';
import { useWorkspace } from '../../hooks/use-workspaces';
import { capitalizeFirst } from '../../utils';

export function WorkspaceDetailPage() {
  const { workspaceId } = useParams({ from: '/workspace/$workspaceId' });
  const navigate = useNavigate();
  const { data: workspace, isLoading } = useWorkspace(workspaceId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-on-surface-variant">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-on-surface mb-2">Workspace not found</h2>
          <p className="text-on-surface-variant mb-6">
            This workspace does not exist or you do not have access to it.
          </p>
          <button
            onClick={() => void navigate({ to: '/workspace' })}
            className="bg-primary hover:bg-primary/90 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
          >
            Back to Workspaces
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-on-surface">
              {capitalizeFirst(workspace.name)}
            </h1>
            {workspace.description && (
              <p className="text-on-surface-variant mt-2">
                {capitalizeFirst(workspace.description)}
              </p>
            )}
          </div>
          <button
            onClick={() => void navigate({ to: '/workspace' })}
            className="text-on-surface-variant hover:text-on-surface transition-colors"
            aria-label="Back to workspaces"
          >
            <span className="material-symbols-outlined text-2xl">close</span>
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-6 mb-12">
          <div className="bg-white rounded-lg p-6 border border-outline-variant">
            <p className="text-on-surface-variant text-sm mb-2">Sources</p>
            <p className="text-3xl font-bold text-on-surface">{workspace.sourceCount}</p>
          </div>
          <div className="bg-white rounded-lg p-6 border border-outline-variant">
            <p className="text-on-surface-variant text-sm mb-2">Notes</p>
            <p className="text-3xl font-bold text-on-surface">{workspace.noteCount}</p>
          </div>
          <div className="bg-white rounded-lg p-6 border border-outline-variant">
            <p className="text-on-surface-variant text-sm mb-2">Chats</p>
            <p className="text-3xl font-bold text-on-surface">{workspace.chatCount}</p>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex gap-4">
          <button
            onClick={() =>
              void navigate({
                to: '/workspace/$workspaceId/studio',
                params: { workspaceId: workspace.id },
              })
            }
            className="flex-1 bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined">edit</span>
            Open Workspace Studio
          </button>
          <button
            onClick={() => void navigate({ to: '/workspace' })}
            className="flex-1 bg-white hover:bg-surface-variant text-on-surface font-semibold py-3 px-6 rounded-lg border border-outline-variant transition-colors"
          >
            Back to All Workspaces
          </button>
        </div>

        {/* Metadata */}
        <div className="mt-12 p-6 bg-white rounded-lg border border-outline-variant">
          <h2 className="text-lg font-semibold text-on-surface mb-4">Workspace Info</h2>
          <div className="space-y-2 text-sm text-on-surface-variant">
            <p>
              <span className="font-medium">Created:</span>{' '}
              {new Date(workspace.createdAt).toLocaleDateString()}
            </p>
            <p>
              <span className="font-medium">Last Updated:</span>{' '}
              {new Date(workspace.updatedAt).toLocaleDateString()}
            </p>
            <p>
              <span className="font-medium">ID:</span> {workspace.id}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
