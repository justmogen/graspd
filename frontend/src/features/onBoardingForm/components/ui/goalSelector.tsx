// Renders the three learning goal options as a responsive grid of cards.
// Used in GoalsPage component of onboarding sequence.

import { BookOpen, CheckCircle2, Layers, Trophy } from 'lucide-react';

import { cn } from '@/lib/cn';

import type { LearningGoal } from '../../store/useOnboardingStore';
import { GOALS_CONFIG } from '../data';

// ─── Types ──────────────────────────────────────────────────────────────────

interface GoalSelectorProps {
  selected: LearningGoal | null;
  onSelect: (goal: LearningGoal) => void;
}

// ── Icon map ──────────────────────────────────────────────────────────────────

const GOAL_ICONS: Record<LearningGoal, React.ReactNode> = {
  understand: <BookOpen size={28} />,
  exams: <Trophy size={28} />,
  both: <Layers size={28} />,
};

// ─── Component ──────────────────────────────────────────────────────────────

export function GoalSelector({ selected, onSelect }: GoalSelectorProps) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      role="radiogroup"
      aria-label="Select your learning goal"
    >
      {GOALS_CONFIG.map((goal) => {
        const isSelected = selected === goal.id;

        return (
          <button
            key={goal.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(goal.id)}
            className={cn(
              'group relative flex flex-col items-center rounded-2xl border p-5 text-center transition-all duration-200 sm:p-7',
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
                'mb-4 flex h-12 w-12 items-center justify-center rounded-full transition-transform group-hover:scale-110 sm:mb-5 sm:h-14 sm:w-14',
                isSelected
                  ? 'bg-primary/20 text-primary'
                  : 'bg-sunken text-muted group-hover:bg-primary/10 group-hover:text-primary',
              )}
            >
              {GOAL_ICONS[goal.id]}
            </div>

            {/* Text */}
            <h3 className="mb-2 text-lg font-bold text-foreground">{goal.title}</h3>
            <p className="text-sm leading-relaxed text-muted">{goal.description}</p>
          </button>
        );
      })}
    </div>
  );
}
