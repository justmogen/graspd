import { useMemo, useState, useEffect, useRef } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Loader2, Search, Plus, X, MoreHorizontal, Pencil, Pin, Trash2 } from 'lucide-react';

import { useSessions } from '../hooks/use-sessions';
import { useTutoringStore } from '../store/tutoring-store';
import { type Session } from '@/lib/session-api';
import { type RagTaxonomySubject } from '../types';
import { cn } from '@/lib/cn';
import { DeleteSessionModal } from './delete-session-modal';

function SessionHistoryItem({
  isActive,
  label,
  onClick,
  onDelete,
  onRename,
  onPin,
}: {
  isActive: boolean;
  label: string;
  onClick: () => void;
  onDelete: () => void;
  onRename: () => void;
  onPin: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  return (
    <div
      className={cn(
        'group relative flex items-center justify-between px-3 py-2.5 rounded-xl transition-all',
        isActive ? 'bg-primary/5' : 'hover:bg-sunken',
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className="flex-1 text-left truncate pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 rounded"
      >
        <span
          className={cn(
            'truncate block text-xs',
            isActive ? 'font-semibold text-primary' : 'font-medium text-foreground',
          )}
        >
          {label}
        </span>
      </button>

      <div
        className={cn(
          'relative flex items-center',
          menuOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100',
        )}
        ref={menuRef}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((prev) => !prev);
          }}
          className={cn(
            'p-1 rounded-lg text-faint hover:text-foreground hover:bg-raised transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20',
            menuOpen && 'bg-raised text-foreground',
          )}
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-full mt-1 w-32 bg-surface shadow-[0_8px_30px_rgb(0,0,0,0.12)] ring-1 ring-border/50 rounded-xl p-1 z-50 animate-in fade-in zoom-in-95 duration-100 origin-top-right">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onRename();
              }}
              className="w-full flex items-center gap-2 text-left px-3 py-2 text-xs font-medium text-foreground hover:bg-raised rounded-lg transition-colors"
            >
              <Pencil className="w-3.5 h-3.5 text-muted" />
              Rename
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onPin();
              }}
              className="w-full flex items-center gap-2 text-left px-3 py-2 text-xs font-medium text-foreground hover:bg-raised rounded-lg transition-colors"
            >
              <Pin className="w-3.5 h-3.5 text-muted" />
              Pin
            </button>
            <div className="h-px w-full bg-border/40 my-1" />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onDelete();
              }}
              className="w-full flex items-center gap-2 text-left px-3 py-2 text-xs font-medium text-error hover:bg-error/10 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function getTimelineBucket(dateStr: string): 'Today' | 'This Week' | 'Older' {
  const date = new Date(dateStr);
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const diffInMs = startOfToday.getTime() - date.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInDays <= 0) return 'Today';
  if (diffInDays < 7) return 'This Week';
  return 'Older';
}

interface SessionHistoryPanelProps {
  subjects: RagTaxonomySubject[];
  subjectId: string;
  activeTopicId?: string | null;
  activeSubStrandId?: string | null;
  activeSubStrandLabel?: string | null;
  currentSessionId?: string | null;
  routeTo?: '/tutoring';
  className?: string;
  onSessionSelect?: () => void;
}

export function SessionHistoryPanel({
  subjects,
  subjectId,
  activeTopicId,
  activeSubStrandId,
  activeSubStrandLabel,
  currentSessionId,
  routeTo = '/tutoring',
  className,
  onSessionSelect,
}: SessionHistoryPanelProps) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Session | null>(null);

  const { data: allSessions, isLoading } = useSessions();
  const selectSubject = useTutoringStore((s) => s.selectSubject);
  const selectTopic = useTutoringStore((s) => s.selectTopic);
  const restoreSession = useTutoringStore((s) => s.restoreSession);

  // Maps setup for fast lookup
  const { topicNameById, subtopicNameById } = useMemo(() => {
    const tMap = new Map<string, string>();
    const sMap = new Map<string, string>();
    for (const sub of subjects) {
      for (const t of sub.topics || []) {
        tMap.set(t.id, t.name);
        for (const st of t.subtopics || []) {
          sMap.set(st.id, st.name);
        }
      }
    }
    return { topicNameById: tMap, subtopicNameById: sMap };
  }, [subjects]);

  const filteredSessions = useMemo(() => {
    if (!allSessions) return [];
    if (!searchQuery.trim()) return allSessions;
    const q = searchQuery.toLowerCase();
    return allSessions.filter((s) => {
      const title = s.title || 'New Session';
      return title.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
    });
  }, [allSessions, searchQuery]);

  // Group by timeline
  const groupedSessions = useMemo(() => {
    const groups: Record<'Today' | 'This Week' | 'Older', Session[]> = {
      Today: [],
      'This Week': [],
      Older: [],
    };
    for (const session of filteredSessions) {
      if (!session.createdAt) continue;
      groups[getTimelineBucket(session.createdAt)].push(session);
    }
    for (const key of Object.keys(groups)) {
      groups[key as keyof typeof groups].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }
    return groups;
  }, [filteredSessions]);

  const handleNavigate = async (session: Session) => {
    await restoreSession(session.id);
    void navigate({
      to: routeTo,
      search: { subject: session.subjectId, sessionId: session.id },
    });
    if (onSessionSelect) onSessionSelect();
  };

  const handleNewChat = () => {
    if (activeTopicId) {
      const topicLabel = topicNameById.get(activeTopicId) ?? 'Topic';
      const selectedSubtopicId = activeSubStrandId ?? activeTopicId;
      const subtopicLabel =
        activeSubStrandLabel ?? subtopicNameById.get(selectedSubtopicId) ?? topicLabel;
      void selectTopic(selectedSubtopicId, subtopicLabel, activeTopicId, topicLabel, true);
    } else {
      selectSubject(subjectId);
    }
    void navigate({
      to: routeTo,
      search: { subject: subjectId },
    });
    if (onSessionSelect) onSessionSelect();
  };

  return (
    <aside
      className={cn('w-full lg:w-80 flex-col bg-raised/50 z-40 h-full flex shrink-0', className)}
    >
      <div className="p-6 pb-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-foreground">Session History</h2>
          <button
            onClick={handleNewChat}
            className="w-8 h-8 rounded-2xl bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors"
            title="New Session"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-faint w-4 h-4" />
          <input
            type="text"
            className="w-full pl-10 pr-9 py-2 bg-surface/50 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground placeholder:text-faint transition-all"
            placeholder="Search sessions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-6 pb-6 space-y-8">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-primary/60" />
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="text-center py-12 flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-surface/50 flex items-center justify-center mb-3">
              <Search className="w-5 h-5 text-faint" />
            </div>
            <p className="text-xs text-muted font-medium">No sessions found</p>
          </div>
        ) : (
          <>
            {(['Today', 'This Week', 'Older'] as const).map((bucket) => {
              const sessions = groupedSessions[bucket];
              if (sessions.length === 0) return null;

              return (
                <section key={bucket}>
                  <h3 className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-faint mb-4 flex items-center gap-2">
                    {bucket} <div className="h-px flex-1 bg-border/40 rounded-lg" />
                  </h3>

                  <div className="space-y-1 mt-3!">
                    {sessions.map((session) => {
                      const label = session.title || 'New Session';
                      const isActive = session.id === currentSessionId;

                      return (
                        <SessionHistoryItem
                          key={session.id}
                          isActive={isActive}
                          label={label}
                          onClick={() => void handleNavigate(session)}
                          onDelete={() => setDeleteTarget(session)}
                          onRename={() => {
                            // TODO: Implement rename
                          }}
                          onPin={() => {
                            // TODO: Implement pin
                          }}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </>
        )}
      </div>

      <DeleteSessionModal
        session={deleteTarget}
        currentSessionId={currentSessionId}
        onClose={() => setDeleteTarget(null)}
      />
    </aside>
  );
}
