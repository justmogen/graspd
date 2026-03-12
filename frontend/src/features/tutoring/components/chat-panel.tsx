/**
 * Main chat area — scrollable message thread + bottom input bar.
 *
 * Features:
 *   - Auto-scroll to latest message
 *   - Rich per-subject welcome (subject-level sessions)
 *   - AI welcome for substrand sessions (local, not seed)
 *   - Streaming-aware (shows typing indicator while AI responds)
 *   - StrandContextBanner pinned above the message thread when a sub-strand is active
 *   - Per-message action bar (Note, Read aloud, I don't get it, etc.) via onSend forwarding
 *   - isEnded prop disables input and shows "Session has ended" placeholder
 */

import { useEffect, useRef } from 'react';

import { cn } from '@/lib/cn';
import type { ChatMessage as ChatMessageType } from '../types';
import { SUBJECT_WELCOMES, DEFAULT_WELCOME } from '../data';
import type { SubjectWelcome } from '../data';

import { ChatMessage } from './chat-message';
import { ChatInput } from './chat-input';
import { TypingIndicator } from './typing-indicator';
import { StrandContextBanner } from './strand-context-banner';
import { SessionSummaryCard } from './session-summary-card';

interface ChatPanelProps {
  messages: ChatMessageType[];
  isStreaming: boolean;
  isLoadingSession: boolean;
  /** True after "End Session & Summarize" — disables input */
  isEnded?: boolean;
  onSend: (message: string) => void;
  /** Called when student taps "Start Another Session" in the summary card */
  onStartAnother?: () => void;
  subjectId: string;
  subjectLabel: string;
  /** Parent strand label — used for the context banner */
  strandLabel: string | null;
  subStrandLabel: string | null;
  studentName: string | null;
  /** ISO Date the session started — used in the summary card timer */
  sessionStartedAt?: Date | null;
}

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
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-4 sm:px-6 pb-48">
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

export function ChatPanel({
  messages,
  isStreaming,
  isLoadingSession,
  isEnded = false,
  onSend,
  onStartAnother,
  subjectId,
  subjectLabel,
  strandLabel,
  subStrandLabel,
  studentName,
  sessionStartedAt,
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
        <div ref={scrollRef} className="flex flex-1 flex-col overflow-y-auto pb-48">
          {/* Strand context banner — pinned to the top of the thread */}
          {strandLabel && subStrandLabel && (
            <StrandContextBanner strandLabel={strandLabel} subStrandLabel={subStrandLabel} />
          )}

          <div className="flex flex-col gap-5 px-4 sm:px-6 pt-5 pb-4">
            {messages.map((msg, idx) => {
              // Determine if this is the last AI message (for action bar visibility)
              const isLastAI =
                msg.role === 'assistant' &&
                messages.slice(idx + 1).every((m) => m.role !== 'assistant');
              // Only the very last message in the thread is potentially streaming
              const isStreamingMessage = isStreaming && idx === messages.length - 1;

              return (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  onSend={onSend}
                  isLastMessage={isLastAI}
                  isStreaming={isStreamingMessage}
                />
              );
            })}

            {isStreaming && messages[messages.length - 1]?.role !== 'assistant' && (
              <TypingIndicator />
            )}
          </div>
        </div>
      )}

      {/* ── Session summary card (shown after "End Session") ── */}
      {isEnded && (
        <div className="absolute inset-x-0 bottom-20 z-10 overflow-y-auto px-4 py-4">
          <SessionSummaryCard
            subjectLabel={subjectLabel}
            strandLabel={strandLabel}
            subStrandLabel={subStrandLabel}
            sessionStartedAt={sessionStartedAt ?? null}
            messageCount={messages.length}
            onStartAnother={onStartAnother ?? (() => undefined)}
          />
        </div>
      )}

      {/* ── Input bar ─────────────────────────────────────── */}
      <ChatInput onSend={onSend} isLoading={isStreaming} isEnded={isEnded} />
    </section>
  );
}
