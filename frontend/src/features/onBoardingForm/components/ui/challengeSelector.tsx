/**
 * challengeSelector.tsx — Multi-select pill list for learning challenges.
 *
 * Helps the AI tutor understand a student’s hurdles and adapt its
 * coaching style accordingly. No selection limit (pick all that apply).
 */

import {
  Brain,
  TimerOff,
  AlarmClock,
  Lightbulb,
  Crosshair,
  History,
  Check,
  type LucideIcon,
} from 'lucide-react';
import { CHALLENGE_OPTIONS } from '../data';

// Icon map keyed by challenge ID — kept local as it’s a display concern
const CHALLENGE_ICONS: Record<string, LucideIcon> = {
  procrastination:  TimerOff,
  'time-mgmt':      AlarmClock,
  'complex-topics': Lightbulb,
  'staying-focused': Crosshair,
  memory:           History,
};

interface Props {
  selected: string[];
  /** Called with the toggled challenge ID. */
  onToggle: (id: string) => void;
}

export default function ChallengeSelector({ selected, onToggle }: Props) {
  return (
    <section className="space-y-4">

      <header>
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <Brain className="text-warning w-5 h-5" />
          Challenges You Face
        </h2>
        <p className="text-xs text-faint mt-1 ml-7">
          Help your AI understand your hurdles so it can support you better.
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        {CHALLENGE_OPTIONS.map((challenge) => {
          const Icon       = CHALLENGE_ICONS[challenge.id] ?? Brain;
          const isSelected = selected.includes(challenge.id);

          return (
            <button
              key={challenge.id}
              type="button"
              onClick={() => onToggle(challenge.id)}
              aria-pressed={isSelected ? 'true' : 'false'}
              className={`
                group flex items-center gap-2 px-5 py-2.5 rounded-full
                text-sm font-medium border-2 select-none outline-none
                transition-all duration-200
                focus-visible:ring-2 focus-visible:ring-primary/30
                ${
                  isSelected
                    ? 'border-warning bg-warning-muted text-warning'
                    : 'border-border bg-surface text-muted hover:border-border-hover hover:bg-raised'
                }
              `}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isSelected ? 'text-warning' : 'text-faint group-hover:text-muted'
                }`}
              />
              <span>{challenge.label}</span>
              {isSelected && (
                <Check className="w-3 h-3 shrink-0 stroke-[3px] animate-in zoom-in duration-200" />
              )}
            </button>
          );
        })}
      </div>

    </section>
  );
}
