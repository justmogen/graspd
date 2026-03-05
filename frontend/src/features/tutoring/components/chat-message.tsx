/**
 * Renders a single message in the tutoring chat.
 *
 * AI messages: left-aligned, gradient bot avatar, glass background,
 * markdown + LaTeX rendered via MarkdownRenderer.
 *
 * Student messages: right-aligned, user avatar, tinted background.
 */

import { Bot, User } from 'lucide-react';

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
        <div className="gradient-primary flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl shadow-md shadow-primary/15">
          <Bot size={18} className="text-inverse" />
        </div>
      ) : (
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-border bg-raised">
          <User size={16} className="text-muted" />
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
