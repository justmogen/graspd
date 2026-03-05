/**
 * goalSelector.tsx — Multi-select pill list for learning goals.
 *
 * Enforces a MAX_GOALS limit with a live counter badge.
 * Pills beyond the limit show as disabled until one is deselected.
 */

import { useMemo } from 'react';
import { Target, Check } from 'lucide-react';
import { GOAL_OPTIONS, MAX_GOALS } from '../data';

interface Props {
  selected: string[];
  /** Called with the toggled goal ID. Limit enforcement also lives in the context reducer. */
  onToggle: (id: string) => void;
}

export default function GoalSelector({ selected, onToggle }: Props) {
  // True once the user has selected the maximum allowed goals
  const atLimit = useMemo(() => selected.length >= MAX_GOALS, [selected.length]);

  return (
    <section className="space-y-3">

      {/* ── Section header with live counter ── */}
      <header className="flex items-start justify-between gap-4">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <Target className="text-accent-coral w-5 h-5 shrink-0" />
          What are your main goals?
        </h2>

        {/* Live counter badge — turns coral at the limit */}
        <span
          className={`
            shrink-0 text-xs font-bold px-2.5 py-1 rounded-full transition-colors duration-200
            ${
              atLimit
                ? 'bg-accent-coral-muted text-accent-coral'
                : 'bg-primary-muted text-primary'
            }
          `}
        >
          {selected.length}&nbsp;/&nbsp;{MAX_GOALS}
        </span>
      </header>

      {/* Helper text */}
      <p className="text-xs text-faint ml-7">
        Select up to{' '}
        <strong className="font-semibold text-muted">{MAX_GOALS}</strong>{' '}
        goals that best describe what you want to achieve.
      </p>

      {/* ── Goal pills ── */}
      <div className="flex flex-wrap gap-3 pt-1">
        {GOAL_OPTIONS.map((goal) => {
          const isActive   = selected.includes(goal.id);
          const isDisabled = !isActive && atLimit;

          return (
            <button
              key={goal.id}
              type="button"
              disabled={isDisabled}
              onClick={() => onToggle(goal.id)}
              aria-pressed={isActive ? 'true' : 'false'}
              className={`
                flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium
                border-2 select-none outline-none transition-all duration-200
                focus-visible:ring-2 focus-visible:ring-primary/30
                ${
                  isActive
                    ? 'border-accent-coral bg-accent-coral-muted text-accent-coral'
                    : isDisabled
                      ? 'border-border bg-surface text-faint opacity-50 cursor-not-allowed'
                      : 'border-border bg-surface text-muted hover:border-border-hover hover:bg-raised'
                }
              `}
            >
              {isActive && (
                <Check className="w-3.5 h-3.5 stroke-[3px] shrink-0" />
              )}
              {goal.label}
            </button>
          );
        })}
      </div>

    </section>
  );
}
