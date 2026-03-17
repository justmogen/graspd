/**
 * RecentWorkspaces — Display list of user workspaces
 *
 * Grid or list view with interactive workspace cards, sorting, and actions.
 */

import { useState } from 'react';
import type { Workspace, SortOption } from '../types/workspace';
import { sortWorkspaces, formatRelativeTime, capitalizeFirst } from '../utils';
import { useDeleteWorkspace } from '../hooks/use-workspaces';

// ─── Delete confirmation modal ────────────────────────────────────────────────

function DeleteWorkspaceModal({
  workspace,
  isPending,
  onConfirm,
  onCancel,
}: {
  workspace: Workspace;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-workspace-title"
    >
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 cursor-default bg-black/30 backdrop-blur-sm"
        onClick={onCancel}
      />
      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50">
            <span className="material-symbols-outlined text-xl text-red-500">delete</span>
          </div>
          <div>
            <h3 id="delete-workspace-title" className="text-base font-bold text-slate-900">
              Delete workspace?
            </h3>
            <p className="text-xs text-slate-500">This action cannot be undone</p>
          </div>
        </div>
        <p className="mb-6 text-sm text-slate-600">
          <span className="font-semibold text-slate-800">
            &quot;{capitalizeFirst(workspace.name)}&quot;
          </span>{' '}
          and all its sources, notes, and chat history will be permanently deleted.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="flex-1 h-10 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="flex-1 h-10 rounded-xl bg-red-500 text-sm font-semibold text-white transition-all hover:bg-red-600 active:scale-[0.97] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isPending ? (
              <>
                <span className="material-symbols-outlined animate-spin text-base">
                  progress_activity
                </span>
                Deleting…
              </>
            ) : (
              'Delete'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

interface RecentWorkspacesProps {
  workspaces: Workspace[];
  isLoading?: boolean;
  onWorkspaceClick?: (workspace: Workspace) => void;
}

export function RecentWorkspaces({
  workspaces,
  isLoading = false,
  onWorkspaceClick,
}: RecentWorkspacesProps) {
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [expandedMenuId, setExpandedMenuId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const deleteWorkspace = useDeleteWorkspace();

  const sortedWorkspaces = sortWorkspaces(workspaces, sortBy);

  const workspaceToDelete = pendingDeleteId
    ? (workspaces.find((w) => w.id === pendingDeleteId) ?? null)
    : null;

  const handleDeleteConfirm = async () => {
    if (!pendingDeleteId) return;
    await deleteWorkspace.mutateAsync(pendingDeleteId);
    setPendingDeleteId(null);
  };

  return (
    <div className="w-full max-w-5xl">
      {/* Divider */}
      <div className="flex items-center gap-4 my-8 opacity-60">
        <div className="h-px bg-slate-300 flex-1"></div>
        <span className="text-slate-500 text-sm font-medium uppercase tracking-wider">
          Workspaces
        </span>
        <div className="h-px bg-slate-300 flex-1"></div>
      </div>

      {/* Sort Controls */}
      {sortedWorkspaces.length > 0 && (
        <div className="flex items-center justify-between mb-6 px-2">
          <span className="text-sm text-slate-500">
            {sortedWorkspaces.length} workspace{sortedWorkspaces.length !== 1 ? 's' : ''}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setSortBy('recent')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                sortBy === 'recent'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-white/60 text-slate-600 hover:bg-white/80'
              }`}
              aria-label="Sort by recent"
            >
              Recent
            </button>
            <button
              onClick={() => setSortBy('alphabetical')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                sortBy === 'alphabetical'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-white/60 text-slate-600 hover:bg-white/80'
              }`}
              aria-label="Sort alphabetically"
            >
              A-Z
            </button>
          </div>
        </div>
      )}

      {/* Workspaces Grid */}
      {sortedWorkspaces.length === 0 ? (
        isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="glass-card rounded-xl p-4 h-44 animate-pulse bg-white/50"
              ></div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <div className="w-24 h-24 bg-white/50 rounded-full flex items-center justify-center mb-6 border border-slate-200 shadow-sm">
              <span className="material-symbols-outlined text-4xl text-slate-400">
                folder_managed
              </span>
            </div>
            <h3 className="text-xl font-semibold text-slate-700 mb-2">No workspaces yet</h3>
            <p className="text-slate-500 max-w-xs mx-auto text-sm">
              Create your first workspace above to get started.
            </p>
          </div>
        )
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {sortedWorkspaces.map((workspace) => (
            <div
              key={workspace.id}
              className="group glass-card rounded-xl p-4 border border-(--g-border) shadow-(--shadow-soft) hover:border-(--g-border-hover) hover:shadow-(--shadow-glow) hover:bg-white/80 transition-all relative flex flex-col min-h-40"
            >
              <button
                className="absolute inset-0 rounded-xl cursor-pointer"
                onClick={() => onWorkspaceClick?.(workspace)}
                aria-label={`Open workspace ${capitalizeFirst(workspace.name)}`}
              />

              {/* Top row */}
              <div className="flex items-start justify-between mb-3 relative z-10">
                <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-base text-blue-500">folder</span>
                </div>
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedMenuId(expandedMenuId === workspace.id ? null : workspace.id);
                    }}
                    className="p-1.5 rounded-lg hover:bg-white/80 transition-colors opacity-0 group-hover:opacity-100"
                    aria-label="Workspace options"
                  >
                    <span className="material-symbols-outlined text-lg">more_vert</span>
                  </button>

                  {/* Dropdown Menu */}
                  {expandedMenuId === workspace.id && (
                    <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-lg border border-slate-200 z-10 min-w-40">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedMenuId(null);
                          setPendingDeleteId(workspace.id);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined text-base">delete</span>
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 line-clamp-2 font-headline mb-1">
                  {capitalizeFirst(workspace.name)}
                </h3>
                {workspace.description && (
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {capitalizeFirst(workspace.description)}
                  </p>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100/80">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">description</span>
                  {workspace.sourceCount} {workspace.sourceCount === 1 ? 'source' : 'sources'}
                </span>
                <span className="text-xs text-slate-400">
                  {formatRelativeTime(workspace.updatedAt)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {workspaceToDelete && (
        <DeleteWorkspaceModal
          workspace={workspaceToDelete}
          isPending={deleteWorkspace.isPending}
          onConfirm={() => {
            void handleDeleteConfirm();
          }}
          onCancel={() => setPendingDeleteId(null)}
        />
      )}
    </div>
  );
}
