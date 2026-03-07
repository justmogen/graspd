// Grid-based grade card selector.
// Each grade renders as a compact card with Material Symbol icon.
// Wraps into a responsive grid layout.

import { CheckCircle2 } from 'lucide-react';

import { cn } from '@/lib/cn';

import { GRADE_CARDS } from '../data';

// ─── Types ──────────────────────────────────────────────────────────────────

interface GradeSelectorProps {
  selected: number | null;
  onSelect: (grade: number) => void;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function GradeSelector({ selected, onSelect }: GradeSelectorProps) {
  return (
    <div
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
      role="radiogroup"
      aria-label="Select your grade"
    >
      {GRADE_CARDS.map((card) => {
        const isSelected = selected === card.grade;
        const isCBCPrimary = card.grade <= 6;

        return (
          <button
            key={card.grade}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={card.label}
            onClick={() => onSelect(card.grade)}
            className={cn(
              'group relative flex flex-col items-center rounded-2xl border p-3.5 sm:p-5 transition-all duration-200',
              'hover:-translate-y-0.5 active:scale-[0.97]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
              isSelected
                ? 'border-primary bg-primary-muted shadow-glow'
                : 'border-border bg-surface hover:border-border-hover hover:bg-raised hover:shadow-soft',
            )}
          >
            {/* Check badge */}
            {isSelected && (
              <div className="absolute right-3 top-3">
                <CheckCircle2 size={16} className="text-primary" />
              </div>
            )}

            {/* Icon orb */}
            <div
              className={cn(
                'mb-3 flex h-11 w-11 items-center justify-center rounded-full transition-transform group-hover:scale-110 sm:mb-4 sm:h-14 sm:w-14',
                isSelected
                  ? 'bg-primary/20 text-primary'
                  : 'bg-sunken text-muted group-hover:bg-primary/10 group-hover:text-primary',
              )}
            >
              <span className="material-symbols-outlined text-[22px] sm:text-[28px]">
                {card.icon}
              </span>
            </div>

            {/* Label */}
            <span className="text-sm font-bold text-foreground sm:text-base">{card.label}</span>
            <span className="mt-0.5 text-[10px] font-medium text-faint sm:text-xs">
              {isCBCPrimary ? 'CBC Primary' : 'Junior Sec'}
            </span>
          </button>
        );
      })}
    </div>
  );
}
