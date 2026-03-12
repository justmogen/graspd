/**
 * Renders a single message in the tutoring chat.
 *
 * AI messages: left-aligned, branded bot avatar, glass background,
 * markdown + LaTeX rendered via MarkdownRenderer. On hover, a row
 * of action buttons fades in below the bubble (Note, Read aloud, etc.)
 *
 * Student messages: right-aligned, user avatar, tinted background.
 *
 * The outer wrapper carries `group/message` so MessageActions can use
 * `group-hover/message:opacity-100` for the fade-in effect.
 */

import { MarkdownRenderer } from '@/components/ui/markdown-renderer';
import { cn } from '@/lib/cn';
import type { ChatMessage as ChatMessageType } from '../types';
import { MessageActions } from './message-actions';

interface ChatMessageProps {
  message: ChatMessageType;
  /** Forward to MessageActions so "I don't get it" / "Explain differently" can send */
  onSend?: (message: string) => void;
  /** When true, action buttons are always visible (for the most recent AI message) */
  isLastMessage?: boolean;
  /** If true, the message is currently being streamed/typed. Actions should be hidden. */
  isStreaming?: boolean;
}

export function ChatMessage({
  message,
  onSend,
  isLastMessage = false,
  isStreaming = false,
}: ChatMessageProps) {
  const isAI = message.role === 'assistant';

  return (
    <div
      className={cn(
        // group/message scopes the hover state so only THIS message's actions reveal
        'group/message flex items-start gap-3.5',
        isAI ? 'max-w-4xl' : 'max-w-2xl self-end flex-row-reverse',
      )}
    >
      {/* ── Avatar ────────────────────────────────────────── */}
      {isAI ? (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary shadow-md shadow-primary/15">
          <span className="material-symbols-outlined text-lg text-inverse">smart_toy</span>
        </div>
      ) : (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-raised">
          <span className="material-symbols-outlined text-base text-muted">person</span>
        </div>
      )}

      {/* ── Bubble + Actions (stacked vertically for AI messages) ── */}
      <div className={cn('flex flex-col', isAI ? 'items-start' : 'items-end')}>
        {/* Bubble */}
        <div
          className={cn(
            'rounded-2xl px-5 py-4 text-base',
            isAI
              ? 'glass-panel rounded-tl-sm border-primary/10 shadow-sm'
              : 'rounded-tr-sm bg-primary/10 border border-primary/20',
          )}
        >
          {isAI ? (
            <MarkdownRenderer content={message.content} />
          ) : (
            <p className="text-base leading-relaxed text-foreground">{message.content}</p>
          )}
        </div>

        {/* Action bar — only for AI messages, fades in on hover. Hidden while streaming. */}
        {isAI && onSend && !isStreaming && (
          <MessageActions content={message.content} onSend={onSend} isLastMessage={isLastMessage} />
        )}
      </div>
    </div>
  );
}
