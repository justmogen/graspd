const fs = require('fs');

const code = `import { useMemo, useState, type MouseEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Trash2, Loader2, Search, Plus, X, ChevronRight } from 'lucide-react';

import { useSessions } from '../hooks/use-sessions';
import { useTutoringStore } from '../store/tutoring-store';
import { type Session } from '@/lib/session-api';
import { type RagTaxonomySubject } from '../types';
import { cn } from '@/lib/cn';
import { DeleteSessionModal } from './delete-session-modal';

function getRelativeTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return \`\${Math.floor(diffInSeconds / 60)}m ago\`;
  if (diffInSeconds < 86400) return \`\${Math.floor(diffInSeconds / 3600)}h ago\`;
  const diffInDays = Math.floor(diffInSeconds / 86400);
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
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

  const { data: allSessions, isLoading } = useSessions({ subjectId });
  const selectSubject = useTutoringStore((s) => s.selectSubject);
  const selectTopic = useTutoringStore((s) => s.selectTopic);
  const restoreSession = useTutoringStore((s) => s.restoreSession);

  // Maps setup for fast lookup
  const { topicNameById, subtopicNameById } = useMemo(() => {
    const tMap = new Map<string, string>();
    const sMap = new Map<string, string>();
    for (const sub of (subjects as any[])) {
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
      const topicName = s.topicId ? topicNameById.get(s.topicId) : 'General';
      const subName = s.subtopicId ? subtopicNameById.get(s.subtopicId) : null;
      return (
        topicName?.toLowerCase().includes(q) ||
        subName?.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
      );
    });
  }, [allSessions, searchQuery, topicNameById, subtopicNameById]);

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
      className={cn(
        'w-[340px] flex-col border-l border-surface-container bg-surface-container-low z-40 h-full flex shrink-0',
        className,
      )}
    >
      <div className="p-6 pb-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline text-lg font-bold text-on-surface">Session History</h2>
          <button
            onClick={handleNewChat}
            className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors"
            title="New Session"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4" />
          <input
            type="text"
            className="w-full pl-10 pr-9 py-2 bg-surface-container-lowest border border-outline-variant/20 rounded-xl text-sm focus:outline-none focus:border-primary/40 text-on-surface placeholder:text-outline"
            placeholder="Search sessions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
             <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface">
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
          <div className="text-center py-8 text-on-surface-variant">
            <p className="text-sm">No sessions found</p>
          </div>
        ) : (
          <>
            {(['Today', 'This Week', 'Older'] as const).map((bucket) => {
              const sessions = groupedSessions[bucket];
              if (sessions.length === 0) return null;

              return (
                <section key={bucket}>
                  <h3 className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-outline mb-4 flex items-center gap-2">
                    {bucket} <div className="h-px flex-1 bg-outline-variant/20" />
                  </h3>
                  
                  <div className={bucket === 'Older' ? "space-y-1" : "space-y-3"}>
                    {sessions.map((session) => {
                      const topicLabel = session.topicId
                        ? topicNameById.get(session.topicId) ?? 'Topic'
                        : 'General Chat';
                      const subLabel = session.subtopicId
                        ? subtopicNameById.get(session.subtopicId) ?? topicLabel
                        : topicLabel;
                      const isActive = session.id === currentSessionId;
                      const timeStr = getRelativeTime(session.createdAt);

                      if (bucket === 'Older') {
                        return (
                          <div
                            key={session.id}
                            onClick={() => handleNavigate(session)}
                            className={cn(
                              "group px-3 py-2 rounded-lg transition-all cursor-pointer flex items-center justify-between",
                              isActive
                                ? "bg-primary/5 border border-primary/20"
                                : "hover:bg-surface-container-highest border border-transparent"
                            )}
                          >
                            <span className="text-xs text-on-surface-variant truncate mr-2">{subLabel}</span>
                            <div className="flex items-center">
                               <button 
                                 className="text-error/0 group-hover:text-error/70 hover:text-error p-1 transition-colors mr-1"
                                 onClick={(e) => { e.stopPropagation(); setDeleteTarget(session); }}
                               >
                                  <Trash2 className="w-3.5 h-3.5" />
                               </button>
                               <ChevronRight className="w-3.5 h-3.5 text-outline opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={session.id}
                          onClick={() => handleNavigate(session)}
                          className={cn(
                            "group p-3 rounded-xl transition-all cursor-pointer border",
                            isActive
                              ? "bg-surface-container-lowest border-primary/20 shadow-xs"
                              : "bg-transparent border-transparent hover:bg-surface-container-highest"
                          )}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className={cn("text-xs line-clamp-1", isActive ? "font-bold text-primary" : "font-medium text-on-surface")}>
                              {subLabel}
                            </span>
                            <span className="text-[10px] text-outline whitespace-nowrap ml-2 mt-0.5">
                              {timeStr}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <p className="text-[11px] text-on-surface-variant line-clamp-1">
                              {topicLabel}
                            </p>
                            <button 
                              className="text-error/0 group-hover:text-error/70 hover:text-error p-1 transition-colors -mb-1 -mr-1"
                              onClick={(e) => { e.stopPropagation(); setDeleteTarget(session); }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </>
        )}
      </div>

      <div className="mt-auto p-6">
        <div className="bg-gradient-to-br from-primary to-primary-container p-5 rounded-2xl relative overflow-hidden group hover:shadow-lg transition-all cursor-pointer">
          <div className="relative z-10">
            <h4 className="text-on-primary font-headline font-bold mb-1">Upload Notes</h4>
            <p className="text-[11px] text-on-primary/80 mb-4 leading-tight">Unlock AI-powered handwritten note analysis.</p>
            <button 
              className="w-full bg-white py-2 rounded-xl text-primary text-xs font-bold hover:bg-opacity-90 transition-all active:scale-95"
              onClick={() => { navigate({ to: '/dashboard' }); }}
            >
              Analyze Now
            </button>
          </div>
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-tertiary-fixed/20 rounded-full blur-2xl group-hover:scale-110 transition-transform"></div>
        </div>
      </div>

      <DeleteSessionModal
        session={deleteTarget}
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={(deletedId) => {
          if (deletedId === currentSessionId) {
            handleNewChat();
          }
        }}
      />
    </aside>
  );
}
`;

fs.writeFileSync('src/features/tutoring/components/session-history-panel.tsx', code);
