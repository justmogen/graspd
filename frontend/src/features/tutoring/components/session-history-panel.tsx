import { useMemo, useState, useEffect, useRef, type CSSProperties } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Loader2, Search, Plus, X, MoreHorizontal, Trash2 } from 'lucide-react';

import { useConversations } from '../hooks/use-conversations';
import { useTutoringStore } from '../store/tutoring-store';
import { type Conversation } from '@/lib/conversation-api';
import { type RagTaxonomySubject } from '../types';
import { cn } from '@/lib/cn';
import { DeleteConversationModal } from './delete-session-modal';

function ConversationHistoryItem({
  isActive,
  label,
  reveal,
  revealDelayMs,
  onClick,
  onDelete,
}: {
  isActive: boolean;
  label: string;
  reveal?: boolean;
  revealDelayMs?: number;
  onClick: () => void;
  onDelete: () => void;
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
        'group relative flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-300 ease-out',
        reveal ? 'animate-history-item' : 'opacity-100 translate-x-0',
        isActive ? 'bg-primary/5' : 'hover:bg-sunken',
      )}
      style={
        reveal
          ? ({
              '--stagger-index': Math.max(0, Math.round((revealDelayMs ?? 0) / 28)),
            } as CSSProperties)
          : undefined
      }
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

interface ConversationHistoryPanelProps {
  subjects: RagTaxonomySubject[];
  subjectId: string;
  activeTopicId?: string | null;
  activeSubStrandId?: string | null;
  activeSubStrandLabel?: string | null;
  currentConversationId?: string | null;
  routeTo?: '/tutoring';
  className?: string;
  onConversationSelect?: () => void;
  staggerReveal?: boolean;
}

export function ConversationHistoryPanel({
  subjects,
  subjectId,
  activeTopicId,
  activeSubStrandId,
  activeSubStrandLabel,
  currentConversationId,
  routeTo = '/tutoring',
  className,
  onConversationSelect,
  staggerReveal = false,
}: ConversationHistoryPanelProps) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);

  const { data: allConversations, isLoading } = useConversations();
  const selectSubject = useTutoringStore((s) => s.selectSubject);
  const selectTopic = useTutoringStore((s) => s.selectTopic);
  const restoreConversation = useTutoringStore((s) => s.restoreConversation);

  // Maps setup for fast lookup
  const topicNameById = useMemo(() => {
    const tMap = new Map<string, string>();
    for (const sub of subjects) {
      for (const t of sub.topics || []) {
        tMap.set(t.id, t.name);
      }
    }
    return tMap;
  }, [subjects]);

  const filteredConversations = useMemo(() => {
    if (!allConversations) return [];
    if (!searchQuery.trim()) return allConversations;
    const q = searchQuery.toLowerCase();
    return allConversations.filter((c) => {
      const title = c.title || 'New Conversation';
      return title.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
    });
  }, [allConversations, searchQuery]);

  // Group by timeline
  const groupedConversations = useMemo(() => {
    const groups: Record<'Today' | 'This Week' | 'Older', Conversation[]> = {
      Today: [],
      'This Week': [],
      Older: [],
    };
    for (const conversation of filteredConversations) {
      if (!conversation.createdAt) continue;
      groups[getTimelineBucket(conversation.createdAt)].push(conversation);
    }
    for (const key of Object.keys(groups)) {
      groups[key as keyof typeof groups].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }
    return groups;
  }, [filteredConversations]);

  const handleNavigate = (conversation: Conversation) => {
    void navigate({
      to: routeTo,
      search: { subject: conversation.subjectId, conversationId: conversation.id },
    });
    void restoreConversation(conversation.id);
    if (onConversationSelect) onConversationSelect();
  };

  const handleNewChat = () => {
    if (activeTopicId) {
      const topicLabel = topicNameById.get(activeTopicId) ?? 'Topic';
      const selectedContextId = activeSubStrandId ?? activeTopicId;
      const contextLabel = activeSubStrandLabel ?? topicLabel;
      void selectTopic(selectedContextId, contextLabel, activeTopicId, topicLabel, true);
    } else {
      selectSubject(subjectId);
    }
    void navigate({
      to: routeTo,
      search: { subject: subjectId },
    });
    if (onConversationSelect) onConversationSelect();
  };

  return (
    <aside
      className={cn('w-full lg:w-80 flex-col bg-surface/40 z-40 h-full flex shrink-0', className)}
    >
      <div className="p-6 pb-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-foreground">Conversation History</h2>
          <button
            onClick={handleNewChat}
            className="w-8 h-8 rounded-2xl bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors"
            title="New Conversation"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-faint w-4 h-4" />
          <input
            type="text"
            className="w-full pl-10 pr-9 py-2 bg-surface/50 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground placeholder:text-faint transition-all"
            placeholder="Search conversations..."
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
        ) : filteredConversations.length === 0 ? (
          <div className="text-center py-12 flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-surface/50 flex items-center justify-center mb-3">
              <Search className="w-5 h-5 text-faint" />
            </div>
            <p className="text-xs text-muted font-medium">No conversations found</p>
          </div>
        ) : (
          <>
            {(['Today', 'This Week', 'Older'] as const).map((bucket) => {
              const conversations = groupedConversations[bucket];
              if (conversations.length === 0) return null;

              return (
                <section key={bucket}>
                  <h3 className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-faint mb-4 flex items-center gap-2">
                    {bucket} <div className="h-px flex-1 bg-border/40 rounded-lg" />
                  </h3>

                  <div className="space-y-1 mt-3!">
                    {conversations.map((conversation, idx) => {
                      const label = conversation.title || 'New Conversation';
                      const isActive = conversation.id === currentConversationId;

                      return (
                        <ConversationHistoryItem
                          key={conversation.id}
                          isActive={isActive}
                          label={label}
                          reveal={staggerReveal}
                          revealDelayMs={Math.min((idx + 1) * 35, 280)}
                          onClick={() => void handleNavigate(conversation)}
                          onDelete={() => setDeleteTarget(conversation)}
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

      <DeleteConversationModal
        conversation={deleteTarget}
        currentConversationId={currentConversationId}
        onClose={() => setDeleteTarget(null)}
      />
    </aside>
  );
}

export { ConversationHistoryPanel as SessionHistoryPanel };
