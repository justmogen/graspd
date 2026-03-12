/**
 * The right sidebar of the tutoring workbench.
 *
 * This panel shows *real* CBC curriculum data fetched from the backend:
 *   - Active strand / sub-strand
 *   - Core Competencies → shown as Learning Objectives
 *   - Values
 *   - Pertinent & Contemporary Issues (PCIs)
 *   - Session notes count (placeholder — notes not yet implemented)
 *   - Session timer + "End Session & Summarize" button
 *
 * When no sub-strand is selected (subject-level session) it shows a
 * gentle prompt to pick a topic. This replaces
 */

import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/cn';
import { useStrandContext } from '../hooks/use-strand-context';

// Pylance-safe local type alias
type Section = { heading: string | null; content: string };

interface SessionContextPanelProps {
  grade: number;
  subject: string;
  subjectLabel: string;
  /** The parent strand label (e.g. "Numbers & Algebra") — from store */
  strandLabel: string | null;
  /** The active sub-strand label (e.g. "Fractions") — from store */
  subStrandLabel: string | null;
  /** ISO or Date session started — used for the timer */
  sessionStartedAt: Date | null;
  /** Number of messages exchanged so far */
  messageCount: number;
  /** Called when student clicks "End Session & Summarize" */
  onEndSession: () => void;
}

/* ─── Utility: extract sections by keyword ───────────────────── */

function findSection(sections: Section[], ...keywords: string[]): Section | undefined {
  return sections.find((s) =>
    keywords.some((kw) => (s.heading ?? '').toLowerCase().includes(kw.toLowerCase())),
  );
}

/**
 * Convert raw section content to a bullet list.
 * The CBC curriculum exports tend to use dash-prefixed bullets or numbered lists.
 * We strip the leading marker and return clean strings.
 */
function parseLines(content: string): string[] {
  return content
    .split('\n')
    .map((line) => line.replace(/^[-•*\d]+[.)]\s*/, '').trim())
    .filter((l) => l.length > 0)
    .slice(0, 6); // cap at 6 so the panel doesn't overflow
}

/* ─── Sub-components ─────────────────────────────────────────── */

/** Thin card used for each section in the panel */
function ContextCard({
  icon,
  title,
  children,
  className,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-surface p-4 flex flex-col gap-3',
        className,
      )}
    >
      <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
        <span className="material-symbols-outlined text-sm text-primary">{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}

/** Session elapsed timer — updates every second */
function SessionTimer({ startedAt }: { startedAt: Date | null }) {
  const [elapsed, setElapsed] = useState(0);
  const rafRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!startedAt) return;
    const tick = () => {
      setElapsed(Math.floor((Date.now() - startedAt.getTime()) / 1000));
    };
    tick();
    rafRef.current = setInterval(tick, 1000);
    return () => {
      if (rafRef.current) clearInterval(rafRef.current);
    };
  }, [startedAt]);

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const label = startedAt
    ? `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    : '—';
  return <span className="font-mono text-sm font-semibold text-foreground">{label}</span>;
}

/** Skeleton while strand context is loading */
function ContextSkeleton() {
  return (
    <div className="flex flex-col gap-3 animate-pulse">
      {[0.9, 0.7, 1, 0.6].map((w, i) => (
        <div key={i} className="h-3 rounded-full bg-raised" style={{ width: `${w * 100}%` }} />
      ))}
    </div>
  );
}

/* ─── Component ─────────────────────────────────────────────── */

export function SessionContextPanel({
  grade,
  subject,
  subjectLabel,
  strandLabel,
  subStrandLabel,
  sessionStartedAt,
  messageCount,
  onEndSession,
}: SessionContextPanelProps) {
  const { data, isLoading } = useStrandContext(grade, subject, strandLabel);
  const sections: Section[] = data?.sections ?? [];

  // ── Parse curriculum sections when data arrives ───────────────────────────
  const competencies = findSection(sections, 'competenc');
  const values = findSection(sections, 'value');
  const pcis = findSection(sections, 'pertinent', 'contemporary', 'pci');

  const objectiveLines = competencies ? parseLines(competencies.content) : [];
  const valueLines = values ? parseLines(values.content) : [];
  const pciLines = pcis ? parseLines(pcis.content) : [];

  return (
    <aside className="hidden w-72 shrink-0 flex-col gap-3 overflow-y-auto pb-4 pr-1 xl:flex">
      {/* ── No substrand selected ─────────────────────────────── */}
      {!strandLabel && (
        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface p-5">
          {/* decorative glow blob */}
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-primary/8 blur-2xl" />

          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-muted">
              <span className="material-symbols-outlined text-2xl text-primary">menu_book</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{subjectLabel}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Select a topic from the sidebar to see CBC learning objectives, values, and
                curriculum context for your session.
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg bg-sunken px-3 py-2 text-xs text-muted">
              <span className="material-symbols-outlined text-sm">arrow_back</span>
              <span>Expand a strand in the sidebar</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Strand / sub-strand header ─────────────────────────── */}
      {strandLabel && (
        <div className="relative overflow-hidden rounded-xl border border-border bg-surface p-4">
          <div className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full bg-primary/10 blur-xl" />
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-faint">
              Session Context
            </span>
            <p className="text-xs text-muted">
              Strand: <span className="font-semibold text-foreground">{strandLabel}</span>
            </p>
            {subStrandLabel && (
              <p className="text-xs text-muted">
                Sub-strand: <span className="font-semibold text-foreground">{subStrandLabel}</span>
              </p>
            )}
            {/* Bloom's level placeholder — will come from AI calibration in future */}
            <div className="mt-1.5 inline-flex w-fit items-center gap-1.5 rounded-md bg-primary-muted px-2 py-1 text-[11px] font-medium text-primary">
              <span className="material-symbols-outlined text-xs">school</span>
              Bloom&apos;s: Applying
            </div>
          </div>
        </div>
      )}

      {/* ── Loading skeleton ──────────────────────────────────── */}
      {strandLabel && isLoading && (
        <ContextCard icon="checklist" title="Learning Objectives">
          <ContextSkeleton />
        </ContextCard>
      )}

      {/* ── Core Competencies → Learning Objectives ──────────── */}
      {strandLabel && !isLoading && objectiveLines.length > 0 && (
        <ContextCard icon="checklist" title="Learning Objectives">
          <ul className="flex flex-col gap-2">
            {objectiveLines.map((line, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs leading-relaxed text-foreground"
              >
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                {line}
              </li>
            ))}
          </ul>
        </ContextCard>
      )}

      {/* ── Values ───────────────────────────────────────────── */}
      {strandLabel && !isLoading && valueLines.length > 0 && (
        <ContextCard icon="favorite" title="Values">
          <div className="flex flex-wrap gap-1.5">
            {valueLines.map((v, i) => (
              <span
                key={i}
                className="rounded-md bg-accent-green-muted px-2 py-0.5 text-[11px] font-medium text-accent-green"
              >
                {v}
              </span>
            ))}
          </div>
        </ContextCard>
      )}

      {/* ── PCIs ─────────────────────────────────────────────── */}
      {strandLabel && !isLoading && pciLines.length > 0 && (
        <ContextCard icon="public" title="Contemporary Issues (PCIs)">
          <div className="flex flex-wrap gap-1.5">
            {pciLines.map((p, i) => (
              <span
                key={i}
                className="rounded-md bg-accent-blue-muted px-2 py-0.5 text-[11px] font-medium text-accent-blue"
              >
                {p}
              </span>
            ))}
          </div>
        </ContextCard>
      )}

      {/* ── Session Notes (placeholder — notes feature coming soon) ── */}
      <ContextCard icon="edit_note" title={`Session Notes (0)`}>
        <button
          type="button"
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-lg border border-dashed',
            'border-border py-2.5 text-xs font-medium text-muted',
            'transition-colors hover:border-primary/40 hover:bg-primary-muted hover:text-primary',
          )}
          // Notes backend not yet implemented — no-op for now
          onClick={() => {}}
          title="Smart notes coming soon"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          Add a note
        </button>
      </ContextCard>

      {/* ── Session timer + end button ────────────────────────── */}
      <ContextCard icon="timer" title="Session">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>Duration</span>
          <SessionTimer startedAt={sessionStartedAt} />
        </div>
        <div className="flex items-center justify-between text-xs text-muted">
          <span>Messages</span>
          <span className="font-semibold text-foreground">{messageCount}</span>
        </div>
        <button
          type="button"
          onClick={onEndSession}
          className={cn(
            'animated-border-btn mt-1 w-full px-3 py-2.5 text-xs font-semibold',
            'flex items-center justify-center gap-2',
          )}
        >
          <span className="material-symbols-outlined text-sm">summarize</span>
          End Session &amp; Summarize
        </button>
      </ContextCard>
    </aside>
  );
}
