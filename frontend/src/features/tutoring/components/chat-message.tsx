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
      {/* ── Bubble + Actions (stacked vertically for AI messages) ── */}
      <div className={cn('flex flex-col flex-1', isAI ? 'items-start' : 'items-end')}>
        {/* Bubble */}
        <div
          className={cn(
            isAI
              ? 'py-4 text-base relative w-full'
              : 'rounded-3xl px-6 py-3.5 text-base relative bg-surface border border-border/50 text-foreground',
          )}
        >
          {isAI ? (
            message.content ? (
              <MarkdownRenderer content={message.content} />
            ) : (
              <div className="flex h-6 items-center gap-1.5 px-2">
                {[0, 200, 400].map((delay) => (
                  <span
                    key={delay}
                    className="h-2 w-2 rounded-full bg-primary"
                    style={{
                      animation: 'typing-dot 1.4s ease-in-out infinite',
                      animationDelay: `${delay}ms`,
                    }}
                  />
                ))}
              </div>
            )
          ) : (
            <p className="text-[16px] leading-[1.75] text-foreground/90 whitespace-pre-wrap">
              {message.content}
            </p>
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
