/**
 * WorkspaceHeader — Page title and description
 *
 * Centered hero section introducing the workspaces feature.
 */

interface WorkspaceHeaderProps {
  showSubtitle?: boolean;
}

export function WorkspaceHeader({ showSubtitle = true }: WorkspaceHeaderProps) {
  return (
    <div className="text-center mb-10 w-full max-w-2xl">
      <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-4 font-headline">
        Workspace Hub
      </h1>
      {showSubtitle && (
        <p className="text-lg text-slate-600 font-body">
          Organize your sources, notes, and AI chats into dedicated projects.
        </p>
      )}
    </div>
  );
}
