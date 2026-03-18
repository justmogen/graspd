/**
 * Action toolbar below AI message bubbles.
 *
 * Visibility logic:
 *   - Last AI message:  actions are ALWAYS visible (no hover needed)
 *   - Older AI messages: hidden by default, revealed on hover (desktop)
 *     or tap (mobile via internal toggle state)
 *
 * Actions:
 *   📝 Note         — bookmark message (backend coming soon)
 *   😕 I don't get it — sends follow-up via onSend
 *   👍 / 👎         — quality feedback (local state, backend soon)
 *   🔄 Explain differently — rephrases via onSend
 *
 * The ActionButton sub-component is a tiny inline icon+label chip — intentionally
 * distinct from the shared StatefulButton (which is a full-width promise-aware CTA).
 */

import { useCallback, useState } from 'react';
import { Bookmark, HelpCircle, ThumbsUp, ThumbsDown, RefreshCw } from 'lucide-react';

import { cn } from '@/lib/cn';

interface MessageActionsProps {
  /** Send a follow-up message on behalf of the user */
  onSend: (message: string) => void;
  /** Called when the student bookmarks this message as a note */
  onNote?: () => void;
  /** When true, actions are always visible (used for the latest AI message) */
  isLastMessage?: boolean;
}

export function MessageActions({ onSend, onNote, isLastMessage = false }: MessageActionsProps) {
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState(false);

  /* ── Follow-up message shortcuts ────────────────────────── */
  const handleDontGetIt = useCallback(() => {
    onSend(
      "I didn't quite understand that explanation. Could you try explaining it differently, " +
        'maybe with a different example that relates to everyday life',
    );
  }, [onSend]);

  const handleExplainDifferently = useCallback(() => {
    onSend(
      'Can you explain that concept in a completely different way? ' +
        'Try using an analogy or a real-world scenario I can picture.',
    );
  }, [onSend]);

  /* ── Feedback (no backend yet — optimistic local state) ─── */
  const handleFeedback = useCallback((vote: 'up' | 'down') => {
    setFeedback((prev) => (prev === vote ? null : vote));
  }, []);

  /* ── Note (no backend yet) ───────────────────────────────── */
  const handleNote = useCallback(() => {
    if (onNote) onNote();
  }, [onNote]);

  /* ── Visibility: always visible for last msg, toggle for older ── */
  const isVisible = isLastMessage || mobileExpanded;

  return (
    <div
      className="flex flex-col items-start"
      /* On mobile, tap the entire container to toggle older messages */
      onClick={!isLastMessage && !mobileExpanded ? () => setMobileExpanded(true) : undefined}
      onKeyDown={(e) => {
        if (!isLastMessage && !mobileExpanded && (e.key === 'Enter' || e.key === ' ')) {
          setMobileExpanded(true);
        }
      }}
      role={!isLastMessage && !mobileExpanded ? 'button' : undefined}
      tabIndex={!isLastMessage && !mobileExpanded ? 0 : undefined}
    >
      {/* Action Bar */}
      <div
        className={cn(
          'inline-flex items-center gap-0.5 flex-wrap rounded-full border border-border/80 bg-surface/50 px-1.5 py-1 shadow-sm backdrop-blur-md transition-all duration-300',
          isLastMessage
            ? 'opacity-100 translate-y-0'
            : isVisible
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 -translate-y-2 pointer-events-none lg:group-hover/message:opacity-100 lg:group-hover/message:translate-y-0 lg:group-hover/message:pointer-events-auto',
        )}
      >
        {/* Note */}
        <ActionButton
          icon={Bookmark}
          label="Save"
          onClick={handleNote}
          title="Save this explanation to your Notebook Workspace"
        />

        {/* I don't get it */}
        <ActionButton icon={HelpCircle} label="I don't get it" onClick={handleDontGetIt} />

        {/* Thumbs up */}
        <ActionButton
          icon={ThumbsUp}
          label=""
          onClick={() => handleFeedback('up')}
          active={feedback === 'up'}
          title="This was helpful"
        />

        {/* Thumbs down */}
        <ActionButton
          icon={ThumbsDown}
          label=""
          onClick={() => handleFeedback('down')}
          active={feedback === 'down'}
          title="This wasn't helpful"
        />

        {/* Explain differently */}
        <ActionButton
          icon={RefreshCw}
          label="Rephrase"
          onClick={handleExplainDifferently}
          variant="accent"
        />

        {/* Mobile collapse — only for expanded older messages */}
        {!isLastMessage && mobileExpanded && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMobileExpanded(false);
            }}
            className="ml-1 flex items-center justify-center rounded-full p-1.5 text-muted hover:bg-surface hover:text-foreground lg:hidden transition-colors"
            aria-label="Collapse actions"
          >
            <span className="text-[10px] font-bold uppercase tracking-wider">✕</span>
          </button>
        )}
      </div>
    </div>
  );
}

/* ─── Reusable action button ─────────────────────────────────── */

interface ActionButtonProps {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
  active?: boolean;
  title?: string;
  variant?: 'default' | 'accent';
}

function ActionButton({
  icon: Icon,
  label,
  onClick,
  active = false,
  title,
  variant = 'default',
}: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={title || label}
      aria-pressed={active}
      className={cn(
        'group flex h-7 items-center gap-1 rounded-full px-2.5 text-[10px] font-semibold tracking-wide uppercase transition-all duration-200',
        active
          ? 'bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20'
          : 'text-muted hover:bg-surface hover:text-foreground hover:shadow-soft',
        variant === 'accent' && !active && 'text-info hover:text-info hover:bg-info/10',
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
      {label && <span className="hidden sm:inline">{label}</span>}
    </button>
  );
}
