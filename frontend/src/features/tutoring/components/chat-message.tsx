/**
 * Renders a single message in the tutoring chat.
 *
 * AI messages: left-aligned, branded bot avatar, glass background,
 * markdown + LaTeX rendered via MarkdownRenderer.
 *
 * Student messages: right-aligned, user avatar, tinted background.
 */

import { MarkdownRenderer } from '@/components/ui/markdown-renderer';
import { cn } from '@/lib/cn';
import type { ChatMessage as ChatMessageType } from '../types';

interface ChatMessageProps {
  message: ChatMessageType;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isAI = message.role === 'assistant';

  return (
    <div
      className={cn(
        'flex items-start gap-3.5',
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

      {/* ── Bubble ────────────────────────────────────────── */}
      <div
        className={cn(
          'rounded-2xl px-5 py-4',
          isAI
            ? 'glass-panel rounded-tl-sm border-primary/10 shadow-sm'
            : 'rounded-tr-sm bg-primary/10 border border-primary/20',
        )}
      >
        {isAI ? (
          <MarkdownRenderer content={message.content} />
        ) : (
          <p className="text-sm leading-relaxed text-foreground">{message.content}</p>
        )}
      </div>
    </div>
  );
}
