/**
 * WorkspaceEmptyState — Display when no workspaces exist
 *
 * Encouraging CTA to create the first workspace.
 */

export function WorkspaceEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="w-24 h-24 bg-white/50 rounded-full flex items-center justify-center mb-6 border border-slate-200 shadow-sm">
        <span className="material-symbols-outlined text-4xl text-slate-400">folder_managed</span>
      </div>
      <h3 className="text-xl font-semibold text-slate-700 mb-2">No workspaces yet</h3>
      <p className="text-slate-500 max-w-xs mx-auto text-sm md:text-base">
        Create your first workspace above to start organizing your sources, notes, and AI chats.
      </p>
    </div>
  );
}
