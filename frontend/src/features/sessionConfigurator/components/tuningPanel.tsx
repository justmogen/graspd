import type { ChangeEvent } from 'react';

export interface TuningPanelProps {
  difficulty: number;
  subject: string;
  subjects?: string[];
  estimatedTime?: string;
  focus?: string;
  onDifficultyChange?: (value: number) => void;
  onSubjectChange?: (subject: string) => void;
  onInitialize?: () => void;
}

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

export function TuningPanel({
  difficulty,
  subject,
  subjects = DEFAULT_SUBJECTS,
  estimatedTime = '15m',
  focus = 'Retention',
  onDifficultyChange,
  onSubjectChange,
  onInitialize,
}: TuningPanelProps) {
  const handleRange = (e: ChangeEvent<HTMLInputElement>) => {
    onDifficultyChange?.(parseInt(e.target.value, 10));
  };

  const handleSubject = (e: ChangeEvent<HTMLSelectElement>) => {
    onSubjectChange?.(e.target.value);
  };

  return (
    <section className="bg-surface rounded-xl p-6 lg:p-8 border border-border shadow-soft flex flex-col justify-between h-full">
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-accent-coral">tune</span>
          <h2 className="text-lg font-bold text-foreground tracking-wide">
            Fine‑Tuning
          </h2>
          <div className="h-px flex-1 bg-border" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <label htmlFor="difficulty-slider" className="text-sm font-bold text-muted">
                Difficulty
              </label>
              <span className="text-xs font-bold text-primary bg-primary-muted px-2 py-1 rounded-sm">
                {difficulty >= 80
                  ? 'Expert'
                  : difficulty >= 50
                  ? 'Advanced'
                  : difficulty >= 25
                  ? 'Intermediate'
                  : 'Beginner'}
              </span>
            </div>
            <input
              id="difficulty-slider"
              type="range"
              value={difficulty}
              min={0}
              max={100}
              onChange={handleRange}
              className="w-full h-1.5 bg-sunken rounded-pill appearance-none cursor-pointer accent-primary"
              title="Difficulty Level"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="focus-subject" className="text-sm font-bold text-muted block">
              Focus Subject
            </label>
            <select
              id="focus-subject"
              value={subject}
              onChange={handleSubject}
              className="w-full bg-sunken border border-border rounded-sm p-3 text-foreground font-medium outline-none focus:border-primary transition-colors cursor-pointer"
            >
              {subjects.map(s => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mt-10 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-4 text-xs font-bold text-faint">
          <span className="flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">schedule</span> Est: {estimatedTime}
          </span>
          <span className="flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">psychology</span> Focus: {focus}
          </span>
        </div>

        <button
          onClick={() => onInitialize?.()}
          className="w-full md:w-auto px-10 py-4 rounded-md bg-primary hover:bg-primary-hover text-inverse font-bold shadow-glow transition-all active:scale-95 flex items-center justify-center gap-2 group"
        >
          Initialize Session
          <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">
            arrow_forward
          </span>
        </button>
      </div>
    </section>
  );
}