/**
 * gradeSelector.tsx — Horizontally-scrollable grade card strip.
 *
 * Scroll behaviour overview:
 *  - overflow-x-auto           → enables scroll when all cards don’t fit
 *  - snap-x / snap-mandatory   → cards snap into view on touch & trackpad
 *  - scrollbar-hide             → hides the native scrollbar for a clean look
 *                                  (script is still interactable via touch/mouse)
 *  - scroll-smooth              → smooth animated scrolling if triggered via JS
 *  - Gradient overlay           → visual cue that more content exists off-screen
 */

import { useRef } from 'react';
import { School, Check } from 'lucide-react';
import type { Grade } from '../data';
import { GRADE_CONFIGS } from '../data';

interface Props {
  selected: Grade;
  onSelect: (val: Grade) => void;
}

export default function GradeSelector({ selected, onSelect }: Props) {
  // Ref kept for potential programmatic scrolling (e.g., scroll to active grade)
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <section className="space-y-3">

      {/* ── Section header ── */}
      <div className="flex items-center justify-between px-1">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <School className="text-primary w-5 h-5" />
          Select Your Current Grade
        </h2>
        {/* Shown only on small screens — hints at horizontal scrolling */}
        {/* <span className="text-[10px] font-bold text-faint uppercase tracking-widest sm:hidden animate-pulse">
          Scroll →
        </span> */}
      </div>

      {/* ── Scroll container ── */}
      <div className="relative group">
        <div
          ref={scrollRef}
          className="
            flex overflow-x-auto gap-3 pb-4 pt-1 px-1
            snap-x snap-mandatory scroll-smooth
            scrollbar-hide scrollbar-thin
          "
        >
          {GRADE_CONFIGS.map((grade) => {
            const isActive = selected === grade.id;

            return (
              <button
                key={grade.id}
                type="button"
                onClick={() => onSelect(grade.id)}
                aria-pressed={isActive ? 'true' : 'false'}
                className={`
                  shrink-0 w-32 snap-start relative p-5 rounded-xl
                  border-2 cursor-pointer text-center
                  outline-none focus-visible:ring-2 focus-visible:ring-primary/30
                  transition-all duration-300
                  ${
                    isActive
                      ? 'border-primary bg-primary-muted shadow-glow -translate-y-1'
                      : 'border-border bg-surface hover:border-border-hover hover:bg-raised'
                  }
                `}
              >
                {/* Active check badge */}
                {isActive && (
                  <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-primary text-inverse flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 stroke-[3px]" />
                  </span>
                )}

                <span
                  className={`block text-2xl font-black ${
                    isActive ? 'text-primary' : 'text-foreground'
                  }`}
                >
                  {grade.label}
                </span>
                <span className="block text-[10px] leading-tight font-bold text-faint uppercase tracking-tight mt-1">
                  {grade.sub}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right-side fade — visual cue indicating more content to the right */}
        <div className="absolute right-0 top-0 bottom-4 w-14 pointer-events-none scroll-fade-right" />
      </div>

    </section>
  );
}
