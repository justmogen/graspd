import type { ChangeEvent } from 'react';
import { StatefulButton } from '@/components/ui/stateful-button';
import { BlurOverlay } from '@/components/ui/blur-overlay';
import { TimerPicker } from './timer-picker';
import { DifficultyBars, ToggleSwitch, DensitySelector } from './tuning-widgets';
import { DIFFICULTY_OPTIONS } from './tuning-constants';
import { SUBJECTS } from '@/features/tutoring/types';
import type { SessionModeId, DifficultyLevel } from '../types/session';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TuningPanelProps {
  activeMode: SessionModeId;
  difficulty: DifficultyLevel;
  /** Subject ID (e.g. 'mathematics') — matches tutoring SUBJECTS */
  subject: string;
  questionDensity: number;
  aiHints: boolean;
  strictTimer: boolean;
  timerMinutes: number;
  onDifficultyChange?: (level: DifficultyLevel) => void;
  onSubjectChange?: (subjectId: string) => void;
  onQuestionDensityChange?: (n: number) => void;
  onToggleAiHints?: () => void;
  onToggleStrictTimer?: () => void;
  onTimerAdjust?: (field: 'hours' | 'minutes', delta: number) => void;
  onTimerPresetSelect?: (minutes: number) => void;
  onInitialize?: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function TuningPanel({
  activeMode,
  difficulty,
  subject,
  questionDensity,
  aiHints,
  strictTimer,
  timerMinutes,
  onDifficultyChange,
  onSubjectChange,
  onQuestionDensityChange,
  onToggleAiHints,
  onToggleStrictTimer,
  onTimerAdjust,
  onTimerPresetSelect,
  onInitialize,
}: TuningPanelProps) {
  const handleSubject = (e: ChangeEvent<HTMLSelectElement>) => onSubjectChange?.(e.target.value);

  // deep-dive: subject remains interactive (student picks what to study);
  //            difficulty, density, hints, timer are irrelevant — blur them.
  // general:   open conversation — no tuning applies — blur everything.
  const shouldBlurDetails = activeMode === 'deep-dive' || activeMode === 'general';
  const shouldBlurSubject = activeMode === 'general';

  const modeLabel =
    activeMode === 'deep-dive'
      ? 'Subject focus only'
      : activeMode === 'general'
        ? 'Open conversation'
        : null;

  return (
    <section className="bg-surface rounded-xl border border-border shadow-soft overflow-hidden">
      <div className="px-5 lg:px-6 py-4 border-b border-border flex items-center gap-3">
        <span className="material-symbols-outlined text-accent-coral text-xl">tune</span>
        <h2 className="text-base font-bold text-foreground tracking-wide">Fine‑Tuning</h2>
        <div className="h-px flex-1 bg-border" />
        {modeLabel && (
          <span className="text-[11px] font-semibold text-faint bg-sunken px-3 py-1 rounded-full whitespace-nowrap">
            {modeLabel}
          </span>
        )}
      </div>

      <div className="p-5 lg:p-6 space-y-5">
        {/*
          2×2 CSS grid — items fill row-by-row so density (col 1, row 2) aligns
          with timer+hints (col 2, row 2) regardless of row-1 height differences.
          Larger gap-x gives visual breathing room between the two columns.
        */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6">
          {/* Row 1 ─ Col 1: Difficulty */}
          <BlurOverlay active={shouldBlurDetails}>
            <div className="space-y-3">
              <p className="text-xs font-bold text-muted uppercase tracking-wide">
                Difficulty Level
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {DIFFICULTY_OPTIONS.map((opt) => {
                  const isActive = difficulty === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onDifficultyChange?.(opt.value)}
                      className={[
                        'flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border',
                        'font-semibold text-xs transition-all duration-150',
                        isActive ? opt.active : opt.idle,
                      ].join(' ')}
                    >
                      <DifficultyBars
                        level={opt.level}
                        barColor={opt.barColor}
                        isActive={isActive}
                      />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </BlurOverlay>

          {/* Row 1 ─ Col 2: Focus Subject — stays live in deep-dive mode */}
          <BlurOverlay active={shouldBlurSubject}>
            <div className="space-y-2.5">
              <label
                htmlFor="focus-subject"
                className="text-xs font-bold text-muted block uppercase tracking-wide"
              >
                Focus Subject
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-base text-muted pointer-events-none">
                  school
                </span>
                <select
                  id="focus-subject"
                  value={subject}
                  onChange={handleSubject}
                  className="w-full appearance-none bg-sunken border border-border rounded-xl py-2.5 pl-9 pr-8 text-sm text-foreground font-medium outline-none focus:border-primary transition-colors cursor-pointer"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-base text-muted pointer-events-none">
                  expand_more
                </span>
              </div>
            </div>
          </BlurOverlay>

          {/* Row 2 ─ Col 1: Question Density */}
          <BlurOverlay active={shouldBlurDetails}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-muted uppercase tracking-wide">
                  Question Density
                </p>
                <span className="text-[11px] font-bold text-primary bg-primary-muted px-2 py-0.5 rounded-md">
                  {questionDensity} Qs
                </span>
              </div>
              <DensitySelector
                value={questionDensity}
                onChange={(v) => onQuestionDensityChange?.(v)}
              />
            </div>
          </BlurOverlay>

          {/* Row 2 ─ Col 2: AI Hints + Strict Timer — visually aligned with density */}
          <BlurOverlay active={shouldBlurDetails}>
            <div className="grid grid-cols-2 gap-2 h-full content-end">
              <ToggleSwitch
                checked={aiHints}
                onChange={() => onToggleAiHints?.()}
                label="AI Hints"
                description="Guided prompts"
                icon="lightbulb"
              />
              <ToggleSwitch
                checked={strictTimer}
                onChange={() => onToggleStrictTimer?.()}
                label="Strict Timer"
                description="Countdown limit"
                icon="timer"
              />
            </div>
          </BlurOverlay>
        </div>

        {strictTimer && !shouldBlurDetails && (
          <div className="animate-in fade-in slide-in-from-top-2 duration-300">
            <TimerPicker
              timerMinutes={timerMinutes}
              onAdjust={(field, delta) => onTimerAdjust?.(field, delta)}
              onPresetSelect={(minutes) => onTimerPresetSelect?.(minutes)}
            />
          </div>
        )}
      </div>

      <div className="px-5 pb-5 lg:px-6 lg:pb-6 pt-4 border-t border-border flex justify-end">
        <StatefulButton
          onClick={() => Promise.resolve(onInitialize?.())}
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
