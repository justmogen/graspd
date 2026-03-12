/**
 * MessageActions
 *
 * Action toolbar below AI message bubbles. Transforms passive reading into
 * interactive engagement.
 *
 * Visibility logic:
 *   - Last AI message:  actions are ALWAYS visible (no hover needed)
 *   - Older AI messages: hidden by default, revealed on hover (desktop)
 *     or tap (mobile via internal toggle state)
 *
 * Actions:
 *   📝 Note         — bookmark message (backend coming soon)
 *   🔊 Read aloud   — SpeechSynthesis, no backend
 *   😕 I don't get it — sends follow-up via onSend
 *   👍 / 👎         — quality feedback (local state, backend soon)
 *   🔄 Explain differently — rephrases via onSend
 *
 * The ActionButton sub-component is a tiny inline icon+label chip — intentionally
 * distinct from the shared StatefulButton (which is a full-width promise-aware CTA).
 */

import { useCallback, useState } from 'react';

import { cn } from '@/lib/cn';

/** Strip basic markdown so text-to-speech doesn't read symbols aloud */
function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/#{1,6}\s/g, '')
    .replace(/\n{2,}/g, '. ')
    .trim();
}

interface MessageActionsProps {
  /** Raw markdown content of the AI message — used for Read Aloud */
  content: string;
  /** Send a follow-up message on behalf of the user */
  onSend: (message: string) => void;
  /** Called when the student bookmarks this message as a note */
  onNote?: () => void;
  /** When true, actions are always visible (used for the latest AI message) */
  isLastMessage?: boolean;
  className?: string;
}

export function MessageActions({
  content,
  onSend,
  onNote,
  isLastMessage = false,
  className,
}: MessageActionsProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  /** Mobile: tap to toggle visibility for non-last messages */
  const [mobileExpanded, setMobileExpanded] = useState(false);

  /* ── Read aloud via browser SpeechSynthesis ──────────────── */
  const handleReadAloud = useCallback(() => {
    if (!('speechSynthesis' in window)) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(stripMarkdown(content));
    utterance.rate = 0.95;
    utterance.pitch = 1;
    // Prefer an English voice — on most browsers the default is fine
    utterance.lang = 'en-GB';
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, [content, isSpeaking]);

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
    // Toggle: clicking again removes the vote
    setFeedback((prev) => (prev === vote ? null : vote));
    // TODO: POST /api/sessions/:id/messages/:msgId/feedback when backend ready
  }, []);

  /* ── Note (no backend yet) ───────────────────────────────── */
  const handleNote = useCallback(() => {
    // TODO: open notes panel / inline note editor
    if (onNote) onNote();
  }, [onNote]);

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-1 pt-3 mt-1',
        'border-t border-border/60',
        'transition-opacity duration-150',
        // Visibility logic:
        // - Last message: always visible
        // - Older messages: hidden until hover (desktop) or tap toggle (mobile)
        isLastMessage
          ? 'opacity-100'
          : cn(
              'opacity-0',
              'group-hover/message:opacity-100', // desktop hover
              mobileExpanded && 'opacity-100', // mobile tap
            ),
        className,
      )}
    >
      {/* Mobile tap hint for older messages */}
      {!isLastMessage && !mobileExpanded && (
        <button
          type="button"
          onClick={() => setMobileExpanded(true)}
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-muted hover:bg-raised lg:hidden"
        >
          <span className="material-symbols-outlined text-sm">touch_app</span>
          <span>Tap for actions</span>
        </button>
      )}

      {/* Actions — always render but hidden via parent opacity on non-last */}
      <div
        className={cn(
          'flex flex-wrap items-center gap-1',
          !isLastMessage && !mobileExpanded && 'hidden lg:flex',
        )}
      >
        {/* Note */}
        <ActionButton icon="edit_note" label="Note" onClick={handleNote} />

        {/* Read aloud */}
        <ActionButton
          icon={isSpeaking ? 'stop_circle' : 'volume_up'}
          label={isSpeaking ? 'Stop' : 'Read aloud'}
          onClick={handleReadAloud}
          active={isSpeaking}
        />

        {/* I don't get it */}
        <ActionButton icon="help" label="I don't get it" onClick={handleDontGetIt} />

        {/* Divider */}
        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        {/* Thumbs up */}
        <ActionButton
          icon="thumb_up"
          label=""
          onClick={() => handleFeedback('up')}
          active={feedback === 'up'}
          title="This was helpful"
        />

        {/* Thumbs down */}
        <ActionButton
          icon="thumb_down"
          label=""
          onClick={() => handleFeedback('down')}
          active={feedback === 'down'}
          title="This wasn't helpful"
        />

        {/* Divider */}
        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        {/* Explain differently */}
        <ActionButton
          icon="refresh"
          label="Explain differently"
          onClick={handleExplainDifferently}
          variant="accent"
        />

        {/* Mobile collapse button */}
        {!isLastMessage && mobileExpanded && (
          <button
            type="button"
            onClick={() => setMobileExpanded(false)}
            className="ml-auto flex items-center justify-center rounded-lg p-1.5 text-muted hover:bg-raised lg:hidden"
            aria-label="Collapse actions"
          >
            <span className="material-symbols-outlined text-sm">close</span>
          </button>
        )}
      </div>
    </div>
  );
}

/* ─── Reusable action button ─────────────────────────────────── */

interface ActionButtonProps {
  icon: string;
  label: string;
  onClick: () => void;
  active?: boolean;
  title?: string;
  variant?: 'default' | 'accent';
}

function ActionButton({
  icon,
  label,
  onClick,
  active = false,
  title,
  variant = 'default',
}: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? label}
      className={cn(
        'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium',
        'transition-all duration-fast select-none',
        variant === 'default' && [
          'text-muted hover:bg-raised hover:text-foreground',
          active && 'bg-primary-muted text-primary hover:bg-primary-muted hover:text-primary',
        ],
        variant === 'accent' && [
          'text-primary border border-primary/20 bg-primary-muted',
          'hover:bg-primary hover:text-inverse hover:border-transparent',
        ],
      )}
    >
      <span className="material-symbols-outlined text-sm leading-none">{icon}</span>
      {label && <span>{label}</span>}
    </button>
  );
}
