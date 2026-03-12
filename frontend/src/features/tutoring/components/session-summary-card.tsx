/**
 * Shown in the chat area (above the locked input) once the student clicks
 * "End Session & Summarize". Provides a clean, celebratory wrap-up view.
 *
 * Content:
 *   - Duration + message count
 *   - Topic covered
 *   - Three actionable next-step suggestions (static for now — AI-generated in Sprint 2)
 *   - CTA buttons: "Go to Dashboard" / "Start Another Session"
 */

import { useNavigate } from '@tanstack/react-router';

import { cn } from '@/lib/cn';

interface SessionSummaryCardProps {
  subjectLabel: string;
  strandLabel: string | null;
  subStrandLabel: string | null;
  /** ISO Date the session started — used to compute duration */
  sessionStartedAt: Date | null;
  /** Total messages exchanged */
  messageCount: number;
  /** Called if student wants to start fresh on the same subject */
  onStartAnother: () => void;
  className?: string;
}

function formatDuration(start: Date | null): string {
  if (!start) return '—';
  const ms = Date.now() - start.getTime();
  const totalSeconds = Math.floor(ms / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

function StatChip({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl bg-primary-muted/60 px-4 py-3 text-center">
      <span className="material-symbols-outlined text-xl text-primary">{icon}</span>
      <span className="text-sm font-bold text-foreground">{value}</span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}

function NextStep({ icon, text, index }: { icon: string; text: string; index: number }) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3',
        'transition-all duration-300',
      )}
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <span className="material-symbols-outlined mt-0.5 shrink-0 text-base text-primary">
        {icon}
      </span>
      <p className="text-sm text-foreground">{text}</p>
    </div>
  );
}

export function SessionSummaryCard({
  subjectLabel,
  strandLabel,
  subStrandLabel,
  sessionStartedAt,
  messageCount,
  onStartAnother,
  className,
}: SessionSummaryCardProps) {
  const navigate = useNavigate();

  const topicLabel = subStrandLabel ?? strandLabel ?? subjectLabel;
  const duration = formatDuration(sessionStartedAt);

  // Derive next-step suggestions contextually (static for now)
  const nextSteps = [
    {
      icon: 'auto_stories',
      text: `Review what you explored in "${topicLabel}" — re-read your notes or the AI explanations.`,
    },
    {
      icon: 'quiz',
      text: `Test yourself with a quick Quickfire session on ${subjectLabel} to reinforce what you covered.`,
    },
    {
      icon: 'school',
      text: `Discuss a tricky concept from today's session with a classmate or teacher to deepen understanding.`,
    },
  ];

  return (
    <div
      className={cn(
        'glass-panel mx-auto w-full max-w-2xl rounded-2xl p-6',
        'border border-primary/20',
        className,
      )}
    >
      {/* ── Header ───────────────────────────────────────── */}
      <div className="mb-5 flex flex-col items-center gap-2 text-center">
        {/* Animated checkmark circle */}
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-glow">
          <span className="material-symbols-outlined text-3xl text-inverse">check_circle</span>
        </div>

        <h2 className="text-xl font-bold text-foreground">Session Complete</h2>
        <p className="text-sm text-muted">
          Great focus on <span className="font-semibold text-primary">{topicLabel}</span>
          {strandLabel && subStrandLabel && <span className="text-muted"> · {strandLabel}</span>}
        </p>
      </div>

      {/* ── Stats row ──────────────────────────────────────── */}
      <div className="mb-5 grid grid-cols-3 gap-2">
        <StatChip icon="timer" label="Duration" value={duration} />
        <StatChip icon="chat_bubble" label="Exchanges" value={String(messageCount)} />
        <StatChip icon="book_2" label="Subject" value={subjectLabel} />
      </div>

      {/* ── Next steps ─────────────────────────────────────── */}
      <div className="mb-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
          What to do next
        </p>
        <div className="flex flex-col gap-2">
          {nextSteps.map((step, i) => (
            <NextStep key={i} icon={step.icon} text={step.text} index={i} />
          ))}
        </div>
      </div>

      {/* ── CTAs ───────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => void navigate({ to: '/dashboard' })}
          className="animated-border-btn-primary flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
        >
          <span className="material-symbols-outlined text-base">home</span>
          Go to Dashboard
        </button>
        <button
          type="button"
          onClick={onStartAnother}
          className="animated-border-btn flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
        >
          <span className="material-symbols-outlined text-base">add_circle</span>
          Start Another Session
        </button>
      </div>
    </div>
  );
}
