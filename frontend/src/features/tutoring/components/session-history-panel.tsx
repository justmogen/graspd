import { useNavigate, useSearch } from '@tanstack/react-router';
import { useSessions, useDeleteSession } from '../hooks/use-sessions';
import { type Session } from '@/lib/session-api';
import { cn } from '@/lib/cn';

/** Help nicely format time like "2 minutes ago" */
function getRelativeTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  const diffInDays = Math.floor(diffInSeconds / 86400);
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) return `${diffInDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

interface SessionHistoryPanelProps {
  subjectId: string;
  activeSubStrandId?: string | null;
  activeSubStrandLabel?: string | null;
}

export function SessionHistoryPanel({
  subjectId,
  activeSubStrandId,
  activeSubStrandLabel,
}: SessionHistoryPanelProps) {
  const { data: allSessions, isLoading: sessionsLoading } = useSessions();
  const navigate = useNavigate();
  const { sessionId: currentSessionId } = useSearch({ from: '/tutoring/' });

  // Filter only sessions for the current subject
  const subjectSessions = (allSessions || []).filter((s) => s.subject === subjectId);

  // Sort descending by date
  subjectSessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // If a topic is selected, we can separate them out, otherwise just show all
  const topicSessions = subjectSessions.filter((s) => s.activeSubStrandId === activeSubStrandId);
  const otherSessions = subjectSessions.filter((s) => s.activeSubStrandId !== activeSubStrandId);

  return (
    <aside className="hidden w-72 shrink-0 flex-col overflow-y-auto border-l border-border bg-background lg:flex">
      <div className="sticky top-0 z-10 bg-background/95 border-b border-border p-4 pb-6 flex flex-col justify-end min-h-[88px] backdrop-blur-sm">
        <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">History</h3>
      </div>

      <div className="flex-1 p-3 flex flex-col gap-6 custom-scrollbar">
        {sessionsLoading ? (
          <div className="flex items-center justify-center gap-2 py-8">
            <span className="material-symbols-outlined animate-spin text-lg text-primary">
              progress_activity
            </span>
            <span className="text-xs text-muted">Loading history...</span>
          </div>
        ) : !subjectSessions.length ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center px-4">
            <div className="size-12 rounded-2xl bg-surface flex items-center justify-center border border-border">
              <span className="material-symbols-outlined text-2xl text-muted">history</span>
            </div>
            <p className="text-sm text-muted">
              Your past {subjectId} conversations will appear here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* Topic specific sessions */}
            {activeSubStrandLabel && topicSessions.length > 0 && (
              <div className="flex flex-col gap-1">
                <div className="px-2 pb-1 text-xs font-semibold text-muted uppercase tracking-wider">
                  {activeSubStrandLabel}
                </div>
                {topicSessions.map((session) => (
                  <SessionItem
                    key={session.id}
                    session={session}
                    isActive={session.id === currentSessionId}
                    onClick={() => {
                      void navigate({
                        to: '/tutoring',
                        search: { subject: session.subject, sessionId: session.id },
                      });
                    }}
                  />
                ))}
              </div>
            )}

            {/* Other sessions (or all if no topic selected) */}
            {otherSessions.length > 0 && (
              <div className="flex flex-col gap-1">
                <div className="px-2 pb-1 text-xs font-semibold text-muted uppercase tracking-wider">
                  {activeSubStrandLabel ? 'Other Topics' : 'Past Conversations'}
                </div>
                {otherSessions.map((session) => (
                  <SessionItem
                    key={session.id}
                    session={session}
                    isActive={session.id === currentSessionId}
                    onClick={() => {
                      void navigate({
                        to: '/tutoring',
                        search: { subject: session.subject, sessionId: session.id },
                      });
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

function SessionItem({
  session,
  isActive,
  onClick,
}: {
  session: Session;
  isActive: boolean;
  onClick: () => void;
}) {
  const { mutate: deleteSession, isPending } = useDeleteSession();

  const { sessionId: currentSessionId } = useSearch({ from: '/tutoring/' });
  const navigate = useNavigate();

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this session?')) {
      deleteSession(session.id, {
        onSuccess: () => {
          if (currentSessionId === session.id) {
            void navigate({ to: '/tutoring', search: { subject: session.subject } });
          }
        },
      });
    }
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'group relative flex w-full flex-col items-start gap-1 rounded-xl px-3 py-2.5 text-left transition-all duration-200',
        isActive
          ? 'bg-primary/10 text-primary'
          : 'text-foreground hover:bg-surface active:scale-[0.98]',
        isPending && 'opacity-50 pointer-events-none',
      )}
    >
      <div className="flex w-full items-center justify-between gap-3">
        <span
          className={cn(
            'truncate text-sm font-medium',
            isActive ? 'text-primary font-semibold' : 'text-foreground group-hover:text-primary',
          )}
        >
          {session.title || session.activeSubStrandLabel || 'General Discussion'}
        </span>
        <button
          onClick={handleDelete}
          className="opacity-0 group-hover:opacity-100 p-1 text-muted hover:text-destructive transition-all rounded-md hover:bg-surface/50 delay-75"
          title="Delete session"
        >
          <span className="material-symbols-outlined text-[16px]">delete</span>
        </button>
      </div>
      <span className={cn('text-[11px]', isActive ? 'text-primary/70' : 'text-muted')}>
        {getRelativeTime(session.createdAt)}
      </span>
    </button>
  );
}
