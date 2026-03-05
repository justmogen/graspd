import { BookOpen, Bus, Bookmark } from 'lucide-react';

import { cn } from '@/lib/cn';

interface ConceptCardProps {
  /** The term being defined */
  term: string;
  /** Concise definition of the concept */
  definition: string;
  /** A real-world analogy using a Kenyan context */
  analogy?: string;
  onSave?: () => void;
  className?: string;
}

/* ─── Component ─────────────────────────────────────────────────── */

export function ConceptCard({ term, definition, analogy, onSave, className }: ConceptCardProps) {
  return (
    <div
      className={cn(
        'glass-card overflow-hidden rounded-xl border border-primary/20 p-5 my-3',
        // Subtle gradient overlay to distinguish from regular glass-cards
        'bg-gradient-to-br from-primary/[0.06] to-accent-blue/[0.03]',
        className,
      )}
    >
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
            <BookOpen size={14} className="text-primary" />
          </div>
          <h4 className="text-base font-bold text-foreground">{term}</h4>
        </div>
        {onSave && (
          <button
            onClick={onSave}
            type="button"
            className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-primary/10 hover:text-primary"
          >
            <Bookmark size={12} />
            Save
          </button>
        )}
      </div>

      {/* ── Definition ──────────────────────────────────────── */}
      <p className="mb-4 border-b border-border pb-4 text-sm leading-relaxed text-muted">
        {definition}
      </p>

      {/* ── Real-world analogy ──────────────────────────────── */}
      {analogy && (
        <div className="rounded-lg border border-border/60 bg-sunken/50 p-4">
          <div className="mb-2 flex items-center gap-2 text-primary">
            <Bus size={14} />
            <span className="text-xs font-bold uppercase tracking-wide">Real World Analogy</span>
          </div>
          <p className="text-sm italic leading-relaxed text-muted">
            {'“'}
            {analogy}
            {'”'}
          </p>
        </div>
      )}
    </div>
  );
}
