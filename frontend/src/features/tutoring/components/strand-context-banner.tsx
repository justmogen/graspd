/**
 * A thin informational strip pinned to the top of the chat message area.
 * Visible only when a sub-strand is actively selected.
 *
 * Purpose (from the research blueprint):
 *   Shows the student — and reminds the AI — exactly what learning objective
 *   the session is scoped to. Transforms the chat from "generic conversation"
 *   into a focused learning session with a visible purpose.
 *
 * Content:
 *   Numbers → Fractions  ·  Bloom's: Applying
 *   "How can fractions help us share things fairly?"  ← key inquiry question
 */

import { cn } from '@/lib/cn';

interface StrandContextBannerProps {
  /** Parent strand label, e.g. "Numbers & Algebra" */
  strandLabel: string;
  /** Active sub-strand label, e.g. "Fractions" */
  subStrandLabel: string;
  /**
   * Optional key inquiry question from the CBC curriculum.
   * Shown in italic beneath the breadcrumb when present.
   */
  keyQuestion?: string | null;
  className?: string;
}

export function StrandContextBanner({
  strandLabel,
  subStrandLabel,
  keyQuestion,
  className,
}: StrandContextBannerProps) {
  return (
    <div
      className={cn(
        // Sits at the very top of the chat thread, before the first message
        'flex flex-col gap-1.5 rounded-t-xl border-b border-border',
        'bg-raised/70 px-5 py-3',
        className,
      )}
    >
      {/* ── Breadcrumb row ──────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Strand → Sub-strand breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
          <span className="material-symbols-outlined text-sm text-primary">category</span>
          <span className="text-foreground">{strandLabel}</span>
          <span className="text-faint">→</span>
          <span className="text-foreground">{subStrandLabel}</span>
        </div>

        {/* Separator dot */}
        <span className="text-faint" aria-hidden="true">
          ·
        </span>

        {/* Bloom's level — static for now; AI calibration in a future sprint */}
        <div className="flex items-center gap-1 rounded-full bg-primary-muted px-2 py-0.5 text-[11px] font-semibold text-primary">
          <span className="material-symbols-outlined text-xs">school</span>
          Bloom&apos;s: Applying
        </div>
      </div>

      {/* ── Key inquiry question ─────────────────────────────────── */}
      {keyQuestion && (
        <p className="text-[11px] leading-relaxed text-muted italic">
          <span className="not-italic font-semibold text-faint">Key question:</span> &quot;
          {keyQuestion}&quot;
        </p>
      )}
    </div>
  );
}
