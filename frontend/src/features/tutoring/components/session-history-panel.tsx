import { useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { History, Trash2, Loader2, BookOpen, MessagesSquare, Plus } from 'lucide-react';
import { useSessions } from '../hooks/use-sessions';
import { useTutoringStore } from '../store/tutoring-store';
import { type Session } from '@/lib/session-api';
import { cn } from '@/lib/cn';
import { DeleteSessionModal } from './delete-session-modal';

/** Format timestamp into a relative human-readable string */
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
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface SessionHistoryPanelProps {
  subjectId: string;
  activeSubStrandId?: string | null;
  activeSubStrandLabel?: string | null;
  /** On mobile, controls visibility via parent tab state */
  className?: string;
  /** Called when a history item is pressed on mobile */
  onSessionSelect?: () => void;
}

export function SessionHistoryPanel({
  subjectId,
  activeSubStrandId,
  activeSubStrandLabel,
  className,
  onSessionSelect,
}: SessionHistoryPanelProps) {
  const { data: allSessions, isLoading: sessionsLoading } = useSessions();
  const navigate = useNavigate();
  const restoreSession = useTutoringStore((s) => s.restoreSession);
  const selectTopic = useTutoringStore((s) => s.selectTopic);
  const { sessionId: currentSessionId } = useSearch({ from: '/tutoring/' });
  const [deleteTarget, setDeleteTarget] = useState<Session | null>(null);

  // Sessions for this subject, newest first
  const subjectSessions = (allSessions ?? [])
    .filter((s) => s.subject === subjectId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Sessions for the active subtopic
  const activeTopicSessions = activeSubStrandId
    ? subjectSessions.filter((s) => s.activeSubStrandId === activeSubStrandId)
    : [];

  // Other sessions grouped by subtopic label
  const otherSessions = subjectSessions.filter((s) => s.activeSubStrandId !== activeSubStrandId);

  const groupedOther = otherSessions.reduce<Record<string, Session[]>>((acc, s) => {
    const key = s.activeSubStrandLabel ?? 'General';
    if (!acc[key]) acc[key] = [];
    acc[key].push(s);
    return acc;
  }, {});

  const handleNavigate = async (session: Session) => {
    await restoreSession(session.id);
    void navigate({
      to: '/tutoring',
      search: { subject: session.subject, sessionId: session.id },
    });
    if (onSessionSelect) onSessionSelect();
  };

  /** Start a fresh chat in the same substrand */
  const handleNewSession = (subStrandId: string, subStrandLabel: string) => {
    // Find a parent strand label from existing sessions (best effort)
    const sample = subjectSessions.find((s) => s.activeSubStrandId === subStrandId);
    const strandLabel = sample?.activeSubStrandLabel ?? subStrandLabel;
    selectTopic(subStrandId + '__new_' + Date.now(), subStrandLabel, strandLabel);
    // selectTopic uses subStrandId as a cache key, so we suffix to force a reset
    // then immediately fix it:
    useTutoringStore.setState({
      activeSubStrandId: subStrandId,
      sessionId: null,
    });
    void navigate({ to: '/tutoring', search: { subject: subjectId } });
    if (onSessionSelect) onSessionSelect();
  };

  return (
    <>
      <aside
        className={cn(
          'flex w-full lg:w-[260px] shrink-0 flex-col h-full border-l border-border/40 bg-background',
          className,
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-2.5 border-b border-border/40 px-5 py-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface">
            <History className="w-4 h-4 text-muted" strokeWidth={2.5} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-[13px] font-semibold text-foreground">History</h3>
            {activeSubStrandLabel && (
              <p className="text-[10px] text-muted truncate max-w-[160px]">
                {activeSubStrandLabel}
              </p>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-3 py-3 flex flex-col gap-4">
          {sessionsLoading ? (
            <div className="flex items-center justify-center gap-2 py-10">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span className="text-xs text-muted">Loading...</span>
            </div>
          ) : subjectSessions.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 px-3 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface">
                <MessagesSquare className="w-5 h-5 text-muted" strokeWidth={2} />
              </div>
              <p className="text-xs text-faint leading-relaxed">
                Your conversations will show up here, grouped by topic.
              </p>
            </div>
          ) : (
            <>
              {/* Current topic sessions */}
              {activeSubStrandLabel && activeTopicSessions.length > 0 && (
                <SessionGroup
                  label={activeSubStrandLabel}
                  subStrandId={activeSubStrandId!}
                  sessions={activeTopicSessions}
                  currentSessionId={currentSessionId ?? null}
                  onNavigate={(s) => {
                    void handleNavigate(s);
                  }}
                  onDelete={setDeleteTarget}
                  onNewSession={handleNewSession}
                  highlighted
                />
              )}

              {/* Other topic groups */}
              {Object.entries(groupedOther).map(([label, sessions]) => {
                const subId = sessions[0]?.activeSubStrandId;
                return (
                  <SessionGroup
                    key={label}
                    label={label}
                    subStrandId={subId ?? ''}
                    sessions={sessions}
                    currentSessionId={currentSessionId ?? null}
                    onNavigate={(s) => {
                      void handleNavigate(s);
                    }}
                    onDelete={setDeleteTarget}
                    onNewSession={subId ? handleNewSession : undefined}
                  />
                );
              })}
            </>
          )}
        </div>
      </aside>

      {/* Delete confirmation modal */}
      <DeleteSessionModal session={deleteTarget} onClose={() => setDeleteTarget(null)} />
    </>
  );
}

/* ─── Session Group ─────────────────────────────────────────── */

function SessionGroup({
  label,
  subStrandId,
  sessions,
  currentSessionId,
  onNavigate,
  onDelete,
  onNewSession,
  highlighted = false,
}: {
  label: string;
  subStrandId: string;
  sessions: Session[];
  currentSessionId: string | null;
  onNavigate: (s: Session) => void;
  onDelete: (s: Session) => void;
  onNewSession?: (subStrandId: string, subStrandLabel: string) => void;
  highlighted?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      {/* Group header */}
      <div className="flex items-center gap-1.5 px-2 pb-1.5">
        <BookOpen
          className={cn('w-3 h-3 shrink-0', highlighted ? 'text-primary' : 'text-muted')}
          strokeWidth={2.5}
        />
        <span
          className={cn(
            'flex-1 text-[10px] font-bold uppercase tracking-widest truncate',
            highlighted ? 'text-primary' : 'text-muted',
          )}
        >
          {label}
        </span>

        {/* New session button */}
        {onNewSession && (
          <button
            type="button"
            onClick={() => onNewSession(subStrandId, label)}
            className="shrink-0 flex items-center justify-center rounded-lg p-1 text-muted hover:text-primary hover:bg-primary/10 transition-all"
            title="Start new session in this topic"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          </button>
        )}
      </div>

      {/* Session items */}
      {sessions.map((session) => (
        <SessionItem
          key={session.id}
          session={session}
          isActive={session.id === currentSessionId}
          onClick={() => onNavigate(session)}
          onDelete={() => onDelete(session)}
        />
      ))}
    </div>
  );
}

/* ─── Session Item ──────────────────────────────────────────── */

function SessionItem({
  session,
  isActive,
  onClick,
  onDelete,
}: {
  session: Session;
  isActive: boolean;
  onClick: () => void;
  onDelete: () => void;
}) {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'group relative flex w-full flex-col items-start gap-0.5 rounded-xl px-3 py-2 text-left transition-all duration-150',
        isActive ? 'bg-primary/10 ring-1 ring-primary/20' : 'hover:bg-surface active:scale-[0.98]',
      )}
      type="button"
    >
      <div className="flex w-full items-start justify-between gap-2">
        <span
          className={cn(
            'text-[13px] font-medium leading-snug line-clamp-2',
            isActive ? 'text-primary font-semibold' : 'text-foreground group-hover:text-primary',
          )}
        >
          {session.title || session.activeSubStrandLabel || 'General Discussion'}
        </span>
        <button
          onClick={handleDelete}
          className="shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 rounded-lg p-1 text-muted hover:text-error hover:bg-error/10 transition-all"
          title="Delete"
          type="button"
        >
          <Trash2 className="w-3.5 h-3.5" strokeWidth={2.5} />
        </button>
      </div>
      <span className={cn('text-[10px]', isActive ? 'text-primary/70' : 'text-faint')}>
        {getRelativeTime(session.createdAt)}
      </span>
    </button>
  );
}
