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
import { Sparkles, Info, Lightbulb } from 'lucide-react';

import { cn } from '@/lib/cn';
import type { ChatMessage as ChatMessageType } from '../types';
import { SUBJECT_WELCOMES, DEFAULT_WELCOME } from '../data';
import type { SubjectWelcome } from '../data';

import { ChatMessage } from './chat-message';
import { ChatInput } from './chat-input';
import { StrandContextBanner } from './strand-context-banner';

interface ChatPanelProps {
  messages: ChatMessageType[];
  isStreaming: boolean;
  isLoadingSession: boolean;
  /** Whether voice mode overlay is active */
  voiceMode?: boolean;
  /** Called when mic button is tapped */
  onVoiceModeToggle?: () => void;
  onSend: (message: string) => void;
  /** Called when a user edits an existing message */
  onEdit?: (messageId: string, text: string) => void;
  /** Called when the stop button is pressed during streaming */
  onStop?: () => void;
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
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-500 shadow-glow">
          <Sparkles className="text-3xl text-inverse w-8 h-8" strokeWidth={2} />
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
        <div className="flex items-center gap-2 rounded-xl bg-primary-muted/50 px-3 py-2 text-xs text-primary font-medium">
          <Info className="w-4 h-4 shrink-0" strokeWidth={2.5} />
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
              'group flex w-44 sm:w-52 flex-col gap-3 rounded-2xl border border-border/60 bg-surface p-4 sm:p-5 text-left transition-all duration-200',
              'hover:border-primary/40 hover:shadow-soft hover:-translate-y-1',
            )}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 transition-colors group-hover:bg-primary/20">
              <Lightbulb className="w-5 h-5 text-primary" strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold text-foreground">{s.label}</span>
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
  voiceMode = false,
  onVoiceModeToggle,
  onSend,
  onEdit,
  onStop,
  subjectId,
  subjectLabel,
  strandLabel,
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
  const skeletonWidthClasses = ['w-full', 'w-[70%]', 'w-[90%]', 'w-1/2'] as const;

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden bg-background lg:bg-surface lg:rounded-3xl lg:border lg:border-border/80 lg:shadow-soft lg:m-2">
      {showLoadingSkeleton ? (
        /* ── Loading skeleton while session fetch is in-flight ─────────────── */
        <div className="flex flex-1 flex-col gap-4 p-6 animate-pulse">
          {skeletonWidthClasses.map((widthClass, i) => (
            <div
              key={i}
              className={cn(
                'h-4 rounded-full bg-raised',
                widthClass,
                i % 2 === 0 ? 'max-w-2xl' : 'max-w-lg self-end',
              )}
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
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-500 shadow-glow">
            <Sparkles className="text-3xl text-inverse w-8 h-8" strokeWidth={2} />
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
                  onEdit={onEdit}
                  isLastMessage={isLastAI}
                  isStreaming={isStreamingMessage}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* ── Input bar ─────────────────────────────────────── */}
      <ChatInput
        onSend={onSend}
        isLoading={isStreaming}
        voiceMode={voiceMode}
        onVoiceModeToggle={onVoiceModeToggle}
        onStop={onStop}
      />
    </section>
  );
}
