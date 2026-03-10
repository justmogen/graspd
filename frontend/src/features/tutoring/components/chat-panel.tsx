/**
 * ChatPanel
 *
 * Main chat area — scrollable message thread + bottom input bar.
 *
 * Features:
 *   - Auto-scroll to latest message
 *   - Rich per-subject welcome (subject-level sessions)
 *   - AI welcome for substrand sessions (local, not seed)
 *   - Streaming-aware (shows typing indicator while AI responds)
 */

import { useEffect, useRef } from 'react';

import { cn } from '@/lib/cn';
import type { ChatMessage as ChatMessageType } from '../types';
import { SUBJECT_WELCOMES, DEFAULT_WELCOME } from '../data';
import type { SubjectWelcome } from '../data';

import { ChatMessage } from './chat-message';
import { ChatInput } from './chat-input';
import { TypingIndicator } from './typing-indicator';

interface ChatPanelProps {
  messages: ChatMessageType[];
  isStreaming: boolean;
  isLoadingSession: boolean;
  onSend: (message: string) => void;
  subjectId: string;
  subjectLabel: string;
  subStrandLabel: string | null;
  studentName: string | null;
}

/* ─── Subject-level welcome ─────────────────────────────────── */

function SubjectWelcomeState({
  welcome,
  subjectLabel,
  studentName,
  onSend,
}: {
  welcome: SubjectWelcome;
  subjectLabel: string;
  studentName: string | null;
  onSend: (msg: string) => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-4 sm:px-6">
      <div className="flex flex-col items-center gap-4 text-center max-w-lg">
        {/* Icon */}
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-glow">
          <span className="material-symbols-outlined text-3xl text-inverse">smart_toy</span>
        </div>

        {/* Greeting + subject name + tagline */}
        <div>
          {studentName && <p className="mb-1 text-sm font-medium text-muted">Hi, {studentName}</p>}
          <h2 className="text-xl font-bold text-foreground sm:text-2xl">{subjectLabel}</h2>
          <p className="mt-1.5 text-base font-medium text-primary/80 italic">{welcome.tagline}</p>
        </div>

        {/* Description */}
        <p className="text-sm leading-relaxed text-muted max-w-md">{welcome.description}</p>

        {/* Sidebar tip */}
        <div className="flex items-center gap-2 rounded-lg bg-primary-muted/50 px-3 py-2 text-xs text-primary font-medium">
          <span className="material-symbols-outlined text-sm">info</span>
          {welcome.tip}
        </div>
      </div>

      {/* Suggestion cards */}
      <div className="flex flex-wrap justify-center gap-3">
        {welcome.suggestions.map((s) => (
          <button
            key={s.label}
            onClick={() => onSend(s.prompt)}
            type="button"
            className={cn(
              'flex w-44 sm:w-52 flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:p-5 text-left transition-all',
              'hover:border-primary/30 hover:shadow-soft hover:-translate-y-0.5',
            )}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-muted">
              <span className="material-symbols-outlined text-lg text-primary">{s.icon}</span>
            </div>
            <span className="text-sm font-semibold text-foreground">{s.label}</span>
            <span className="text-xs leading-relaxed text-muted line-clamp-2">{s.prompt}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Component ─────────────────────────────────────────────── */

export function ChatPanel({
  messages,
  isStreaming,
  isLoadingSession,
  onSend,
  subjectId,
  subjectLabel,
  subStrandLabel,
  studentName,
}: ChatPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isEmpty = messages.length === 0;

  // Auto-scroll on new messages or streaming updates
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isStreaming]);

  const welcome: SubjectWelcome = SUBJECT_WELCOMES[subjectId] ?? DEFAULT_WELCOME;

  // Subject-level empty state (no substrand selected, no messages yet)
  const showSubjectWelcome = isEmpty && !subStrandLabel && !isLoadingSession;
  const showLoadingSkeleton = isLoadingSession && isEmpty;

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface/60">
      {showLoadingSkeleton ? (
        /* ── Loading skeleton while session fetch is in-flight ─────────────── */
        <div className="flex flex-1 flex-col gap-4 p-6 animate-pulse">
          {[1, 0.7, 0.9, 0.5].map((w, i) => (
            <div
              key={i}
              className={cn(
                'h-4 rounded-full bg-raised',
                i % 2 === 0 ? 'max-w-2xl' : 'max-w-lg self-end',
              )}
              style={{ width: `${w * 100}%` }}
            />
          ))}
        </div>
      ) : showSubjectWelcome ? (
        /* ── Subject-level welcome ────────────────────────── */
        <SubjectWelcomeState
          welcome={welcome}
          subjectLabel={subjectLabel}
          studentName={studentName}
          onSend={onSend}
        />
      ) : isEmpty ? (
        /* ── Substrand selected but no messages (edge case) ── */
        <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-glow">
            <span className="material-symbols-outlined text-3xl text-inverse">smart_toy</span>
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold text-foreground sm:text-2xl">{subStrandLabel}</h2>
            <p className="mt-2 text-sm text-muted">Type a question below to get started</p>
          </div>
        </div>
      ) : (
        /* ── Message thread ───────────────────────────────── */
        <div
          ref={scrollRef}
          className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 sm:px-6 pt-6 pb-28"
        >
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
