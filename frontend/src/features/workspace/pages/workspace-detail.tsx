/**
 * WorkspaceDetailPage
 *
 * Individual workspace view with overview, stats, settings, and resource management.
 */

import { useParams, useNavigate } from '@tanstack/react-router';
import { useWorkspace } from '../hooks/use-workspaces';
import { capitalizeFirst } from '../utils';

export function WorkspaceDetailPage() {
  const { workspaceId } = useParams({ from: '/workspace/$workspaceId' });
  const navigate = useNavigate();
  const { data: workspace, isLoading } = useWorkspace(workspaceId);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-pattern flex items-center justify-center">
        <div className="glass-card rounded-xl p-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-white/50 rounded w-64"></div>
            <div className="h-4 bg-white/50 rounded w-96"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!workspace) {
    return null;
  }

  return (
    <div className="relative min-h-screen bg-pattern overflow-x-hidden">
      {/* Decorative Blobs */}
      <div className="blob-1"></div>
      <div className="blob-2"></div>
      <div className="blob-3"></div>

      {/* Main Content */}
      <main className="relative z-10 flex flex-col items-center pt-16 pb-24 px-6 md:px-12 w-full max-w-7xl mx-auto">
        {/* Header with Back Button */}
        <div className="w-full flex items-center gap-4 mb-8">
          <button
            onClick={() => void navigate({ to: '/workspace' })}
            className="p-2 hover:bg-white/60 rounded-lg transition-colors"
            aria-label="Go back"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 font-headline">
              {capitalizeFirst(workspace.name)}
            </h1>
            {workspace.description && (
              <p className="text-slate-600 mt-2">{capitalizeFirst(workspace.description)}</p>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="glass-card rounded-xl p-6 border border-white/60">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Sources</p>
                <p className="text-3xl font-bold text-slate-900 mt-2">{workspace.sourceCount}</p>
              </div>
              <span className="material-symbols-outlined text-3xl text-blue-400">description</span>
            </div>
          </div>

          <div className="glass-card rounded-xl p-6 border border-white/60">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Notes</p>
                <p className="text-3xl font-bold text-slate-900 mt-2">{workspace.noteCount}</p>
              </div>
              <span className="material-symbols-outlined text-3xl text-green-400">note</span>
            </div>
          </div>

          <div className="glass-card rounded-xl p-6 border border-white/60">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Chats</p>
                <p className="text-3xl font-bold text-slate-900 mt-2">{workspace.chatCount}</p>
              </div>
              <span className="material-symbols-outlined text-3xl text-purple-400">chat</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
