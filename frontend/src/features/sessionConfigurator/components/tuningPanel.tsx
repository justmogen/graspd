import type { ChangeEvent } from 'react';
import { cn } from '@/lib/cn';
import { StatefulButton } from '@/components/ui/stateful-button';
import type { SessionModeId, DifficultyLevel } from '../types/session';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TuningPanelProps {
  activeMode: SessionModeId;
  difficulty: DifficultyLevel;
  subject: string;
  subjects?: string[];
  questionDensity: number;
  aiHints: boolean;
  strictTimer: boolean;
  /** Externally controlled loading state — disables the footer button. */
  isStarting?: boolean;
  onDifficultyChange?: (level: DifficultyLevel) => void;
  onSubjectChange?: (subject: string) => void;
  onQuestionDensityChange?: (n: number) => void;
  onToggleAiHints?: () => void;
  onToggleStrictTimer?: () => void;
  onInitialize?: () => Promise<void>;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const DEFAULT_SUBJECTS = [
  'Mathematics',
  'Pre-Technical Studies',
  'Kiswahili',
  'Language Activities',
  'Integrated Science',
  'CRE',
  'IRE',
  'Creative Arts & Sports',
  'Agriculture',
];

const DIFFICULTY_OPTIONS: {
  label: string;
  value: DifficultyLevel;
  icon: string;
  active: string;
  idle: string;
}[] = [
  {
    label: 'Easy',
    value: 'easy',
    icon: 'sentiment_satisfied',
    active: 'bg-accent-green-muted text-accent-green border-accent-green/30',
    idle: 'bg-sunken text-muted border-border hover:border-border-hover hover:bg-raised',
  },
  {
    label: 'Medium',
    value: 'medium',
    icon: 'sentiment_neutral',
    active: 'bg-warning-muted text-warning border-warning/30',
    idle: 'bg-sunken text-muted border-border hover:border-border-hover hover:bg-raised',
  },
  {
    label: 'Hard',
    value: 'hard',
    icon: 'local_fire_department',
    active: 'bg-accent-coral-muted text-accent-coral border-accent-coral/30',
    idle: 'bg-sunken text-muted border-border hover:border-border-hover hover:bg-raised',
  },
];

// density labels no longer used for custom values

// ─── Sub-component: ToggleSwitch ─────────────────────────────────────────────

interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  icon: string;
}

function ToggleSwitch({ checked, onChange, label, icon }: ToggleSwitchProps) {
  return (
    <div
      role="switch"
      aria-checked={checked}
      tabIndex={0}
      onClick={onChange}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onChange();
      }}
      className={cn(
        'flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border cursor-pointer',
        'transition-all duration-200 select-none',
        checked
          ? 'bg-primary-muted border-primary/20'
          : 'bg-sunken border-border hover:border-border-hover hover:bg-raised',
      )}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={cn(
            'material-symbols-outlined text-[15px] shrink-0',
            checked ? 'text-primary' : 'text-muted',
          )}
        >
          {icon}
        </span>
        <p
          className={cn('text-xs font-bold truncate', checked ? 'text-primary' : 'text-foreground')}
        >
          {label}
        </p>
      </div>

      {/* Pill */}
      <div
        className={cn(
          'relative w-8 h-4 rounded-full shrink-0 transition-colors duration-200',
          checked ? 'bg-primary' : 'bg-border',
        )}
      >
        <div
          className={cn(
            'absolute top-0.5 w-3 h-3 bg-white rounded-full shadow-soft transition-transform duration-200',
            checked ? 'translate-x-4' : 'translate-x-0.5',
          )}
        />
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function TuningPanel({
  activeMode,
  difficulty,
  subject,
  subjects = DEFAULT_SUBJECTS,
  questionDensity,
  aiHints,
  strictTimer,
  isStarting = false,
  onDifficultyChange,
  onSubjectChange,
  onQuestionDensityChange,
  onToggleAiHints,
  onToggleStrictTimer,
  onInitialize,
}: TuningPanelProps) {
  const handleSubject = (e: ChangeEvent<HTMLSelectElement>) => {
    onSubjectChange?.(e.target.value);
  };

  const isDeepDive = activeMode === 'deep-dive';

  return (
    <section className="bg-surface rounded-xl border border-border shadow-soft overflow-hidden">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="px-5 lg:px-6 py-4 border-b border-border flex items-center gap-3">
        <span className="material-symbols-outlined text-accent-coral text-xl">tune</span>
        <h2 className="text-base font-bold text-foreground tracking-wide">Fine‑Tuning</h2>
        <div className="h-px flex-1 bg-border" />
        {isDeepDive && (
          <span className="text-[11px] font-semibold text-faint bg-sunken px-3 py-1 rounded-full whitespace-nowrap">
            Subject focus only
          </span>
        )}
      </div>

      <div className="p-5 lg:p-6 space-y-5">
        {/* grid: col1 subject+toggles, col2 difficulty+density */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* column1 */}
          <div className="space-y-4">
            {/* focus subject */}
            <div className="space-y-1.5">
              <label
                htmlFor="focus-subject"
                className="text-xs font-bold text-muted block uppercase tracking-wide"
              >
                Focus Subject
              </label>
              <select
                id="focus-subject"
                value={subject}
                onChange={handleSubject}
                className={cn(
                  'w-full max-w-75 bg-sunken border border-border rounded-lg py-2 px-3 text-sm text-foreground font-medium',
                  'outline-none focus:border-primary transition-colors cursor-pointer',
                )}
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* toggles below subject */}
            <div
              className={cn(
                'max-w-48 flex gap-2',
                isDeepDive ? 'opacity-25 blur-[2px] pointer-events-none select-none' : '',
              )}
            >
              <div className="flex-1">
                <ToggleSwitch
                  checked={aiHints}
                  onChange={() => onToggleAiHints?.()}
                  label="AI Hints"
                  icon="lightbulb"
                />
              </div>
              <div className="flex-1">
                <ToggleSwitch
                  checked={strictTimer}
                  onChange={() => onToggleStrictTimer?.()}
                  label="Strict Timer"
                  icon="timer"
                />
              </div>
            </div>
          </div>

          {/* column2 */}
          <div
            className={cn(
              'space-y-4',
              isDeepDive ? 'opacity-25 blur-[2px] pointer-events-none select-none' : '',
            )}
          >
            {/* difficulty */}
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-muted uppercase tracking-wide">
                Difficulty Level
              </p>
              <div
                className={cn(
                  'grid grid-cols-3 gap-1.5 transition-all duration-500',
                  isDeepDive ? 'opacity-25 blur-[2px] pointer-events-none select-none' : '',
                )}
                aria-hidden={isDeepDive}
              >
                {DIFFICULTY_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => onDifficultyChange?.(opt.value)}
                    className={cn(
                      'flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg border',
                      'font-semibold text-xs transition-all duration-150',
                      difficulty === opt.value ? opt.active : opt.idle,
                    )}
                  >
                    <span className="material-symbols-outlined text-[14px] leading-none">
                      {opt.icon}
                    </span>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* question density right below difficulty */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-muted uppercase tracking-wide">
                  Question Density
                </p>
                <span className="text-[11px] font-bold text-primary bg-primary-muted px-2 py-0.5 rounded-md">
                  {questionDensity} Qs
                </span>
              </div>
              <input
                id="question-density"
                type="range"
                min={10}
                max={50}
                step={5}
                value={questionDensity}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  onQuestionDensityChange?.(parseInt(e.target.value, 10))
                }
                className="w-full h-1 bg-sunken rounded-full appearance-none cursor-pointer accent-primary"
                title="Question Density"
              />
              <div className="flex justify-between text-[10px] text-faint font-medium px-0.5">
                <span>10</span>
                <span>20</span>
                <span>30</span>
                <span>40</span>
                <span>50</span>
              </div>
            </div>
          </div>
        </div>

        {/* nothing else below row1 */}
      </div>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <div className="px-5 pb-5 lg:px-6 lg:pb-6 pt-4 border-t border-border flex justify-end">
        <StatefulButton
          onClick={async () => {
            if (onInitialize) await onInitialize();
          }}
          disabled={isStarting}
          variant="primary"
          className="w-full sm:w-auto px-7 py-2.5 text-sm flex items-center justify-center gap-1.5"
          successLabel="Session ready!"
          loadingLabel="Starting…"
        >
          Initialize Session
          <span className="material-symbols-outlined text-base group-hover:translate-x-1 transition-transform">
            arrow_forward
          </span>
        </StatefulButton>
      </div>
    </section>
  );
}
