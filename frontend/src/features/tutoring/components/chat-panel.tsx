/**
 * ChatPanel
 *
 * Main chat area — scrollable message thread + bottom input bar.
 *
 * Features:
 *   - Auto-scroll to latest message
 *   - Empty state with prompt suggestions
 *   - Streaming-aware (shows typing indicator while AI responds)
 *   - Chat fills the majority of the page width
 */

import { useEffect, useRef } from 'react';

import { Sparkles, BookOpen, HelpCircle } from 'lucide-react';

import { cn } from '@/lib/cn';
import type { ChatMessage as ChatMessageType } from '../types';

import { ChatMessage } from './chat-message';
import { ChatInput } from './chat-input';
import { TypingIndicator } from './typing-indicator';

interface ChatPanelProps {
  messages: ChatMessageType[];
  isStreaming: boolean;
  onSend: (message: string) => void;
  subjectLabel: string;
  subStrandLabel: string | null;
}

interface Suggestion {
  icon: typeof Sparkles;
  label: string;
  prompt: string;
}

function getSuggestions(subjectLabel: string): Suggestion[] {
  return [
    {
      icon: Sparkles,
      label: 'Explain a concept',
      prompt: `Explain the most important concept in ${subjectLabel} I should know`,
    },
    {
      icon: BookOpen,
      label: 'Practice problem',
      prompt: `Give me a practice problem for ${subjectLabel}`,
    },
    {
      icon: HelpCircle,
      label: 'Ask anything',
      prompt: `What topics should I focus on in ${subjectLabel}?`,
    },
  ];
}

/* ─── Component ─────────────────────────────────────────────── */

export function ChatPanel({
  messages,
  isStreaming,
  onSend,
  subjectLabel,
  subStrandLabel,
}: ChatPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isEmpty = messages.length === 0;

  // Auto-scroll on new messages or streaming updates
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isStreaming]);

  const suggestions = getSuggestions(subjectLabel);

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface/30">
      {isEmpty ? (
        /* ── Empty state ──────────────────────────────────── */
        <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="gradient-primary flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg shadow-primary/20">
              <Sparkles size={28} className="text-inverse" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">
                {subStrandLabel
                  ? `Let's study ${subStrandLabel}`
                  : `Ready to learn ${subjectLabel}`}
              </h2>
              <p className="mt-2 text-sm text-muted">
                Pick a topic from the sidebar or ask anything below
              </p>
            </div>
          </div>

          {/* Suggestion cards */}
          <div className="flex gap-3">
            {suggestions.map((s) => (
              <button
                key={s.label}
                onClick={() => onSend(s.prompt)}
                type="button"
                className={cn(
                  'glass-panel flex w-44 flex-col gap-2 rounded-xl p-4 text-left transition-all',
                  'hover:border-primary/30 hover:shadow-sm',
                )}
              >
                <s.icon size={18} className="text-primary" />
                <span className="text-sm font-medium text-foreground">{s.label}</span>
                <span className="text-xs text-muted line-clamp-2">{s.prompt}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* ── Message thread ───────────────────────────────── */
        <div ref={scrollRef} className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 pt-6 pb-28">
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}

          {isStreaming && messages[messages.length - 1]?.role !== 'assistant' && (
            <TypingIndicator />
          )}
        </div>
      )}

      {/* ── Input bar ─────────────────────────────────────── */}
      <ChatInput onSend={onSend} isLoading={isStreaming} />
    </section>
  );
}
