//5-column grid of buttons representing each grade

import { CheckCircle2 } from 'lucide-react';

import { cn } from '@/lib/cn';

import { GRADES } from '../data';

// ─── Types ──────────────────────────────────────────────────────────────────

interface GradeSelectorProps {
  selected: number | null;
  onSelect: (grade: number) => void;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function GradeSelector({ selected, onSelect }: GradeSelectorProps) {
  return (
    <div className="grid grid-cols-5 gap-2.5" role="radiogroup" aria-label="Select your grade">
      {GRADES.map((grade) => {
        const isSelected = selected === grade;
        return (
          <button
            key={grade}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={`Grade ${grade}`}
            onClick={() => onSelect(grade)}
            className={cn(
              'relative flex aspect-square flex-col items-center justify-center',
              'rounded-xl border font-bold transition-all duration-200',
              'hover:scale-105 active:scale-95',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
              isSelected
                ? 'border-primary bg-primary-muted text-foreground shadow-glow'
                : 'border-border bg-surface text-muted hover:border-border-hover hover:bg-raised',
            )}
          >
            {isSelected && (
              <div className="absolute right-1.5 top-1.5">
                <CheckCircle2 size={12} className="text-primary" />
              </div>
            )}
            <span className="text-2xl font-black leading-none">{grade}</span>
            <span className="mt-0.5 text-[10px] font-semibold opacity-60">Grade</span>
          </button>
        );
      })}
    </div>
  );
}
