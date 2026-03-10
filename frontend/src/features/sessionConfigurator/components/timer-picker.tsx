import { cn } from '@/lib/cn';
import { TIMER_PRESETS } from './tuning-constants';

interface TimerPickerProps {
  timerMinutes: number;
  onAdjust: (field: 'hours' | 'minutes', delta: number) => void;
  onPresetSelect: (minutes: number) => void;
}

export function TimerPicker({ timerMinutes, onAdjust, onPresetSelect }: TimerPickerProps) {
  const hours = Math.floor(timerMinutes / 60);
  const mins = timerMinutes % 60;

  return (
    <div className="overflow-hidden rounded-xl border border-primary/15 bg-linear-to-r from-primary-muted/40 to-accent-blue-muted/20">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-primary/10 px-4 py-3 sm:px-5">
        <span className="material-symbols-outlined text-base text-primary">schedule</span>
        <p className="text-sm font-semibold text-foreground">Session Duration</p>
        <span className="ml-auto rounded-md bg-primary/10 px-2.5 py-1 text-[11px] font-bold tabular-nums text-primary">
          {hours > 0 ? `${hours}h ` : ''}
          {mins > 0 ? `${mins}m` : hours > 0 ? '' : '0m'}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-col gap-5 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
        {/* Digital spinner */}
        <div className="flex items-center justify-center gap-2 sm:justify-start">
          <SpinnerColumn
            value={hours}
            label="hrs"
            onUp={() => onAdjust('hours', 1)}
            onDown={() => onAdjust('hours', -1)}
            disabledUp={timerMinutes >= 240}
            disabledDown={hours <= 0}
          />
          <span className="mb-6 select-none text-2xl font-extrabold text-border">:</span>
          <SpinnerColumn
            value={mins}
            label="min"
            onUp={() => onAdjust('minutes', 1)}
            onDown={() => onAdjust('minutes', -1)}
            disabledUp={timerMinutes >= 240}
            disabledDown={mins <= 0 && hours <= 0}
          />
        </div>

        {/* Divider */}
        <div className="h-px w-full bg-border/50 sm:h-20 sm:w-px" />

        {/* Quick presets */}
        <div className="flex flex-1 flex-col gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Quick Select</p>
          <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
            {TIMER_PRESETS.map((p) => (
              <button
                key={p.minutes}
                type="button"
                onClick={() => onPresetSelect(p.minutes)}
                className={cn(
                  'rounded-lg border py-2.5 text-xs font-bold transition-all duration-150 sm:px-3.5 sm:py-2',
                  timerMinutes === p.minutes
                    ? 'border-primary bg-primary text-inverse shadow-glow'
                    : 'border-border bg-raised text-muted hover:border-primary/30 hover:text-foreground',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Spinner column (hours or minutes) ── */

interface SpinnerColumnProps {
  value: number;
  label: string;
  onUp: () => void;
  onDown: () => void;
  disabledUp: boolean;
  disabledDown: boolean;
}

function SpinnerColumn({
  value,
  label,
  onUp,
  onDown,
  disabledUp,
  disabledDown,
}: SpinnerColumnProps) {
  const btnClass =
    'flex h-9 w-14 items-center justify-center rounded-lg text-muted transition-colors active:bg-raised hover:bg-raised hover:text-foreground disabled:opacity-30 sm:h-7 sm:w-12';

  return (
    <div className="flex flex-col items-center gap-1">
      <button type="button" onClick={onUp} disabled={disabledUp} className={btnClass}>
        <span className="material-symbols-outlined text-lg">keyboard_arrow_up</span>
      </button>
      <div className="flex h-16 w-20 items-center justify-center rounded-xl border border-border bg-surface text-3xl font-extrabold tabular-nums text-foreground shadow-soft sm:h-14 sm:w-16 sm:text-2xl">
        {String(value).padStart(2, '0')}
      </div>
      <button type="button" onClick={onDown} disabled={disabledDown} className={btnClass}>
        <span className="material-symbols-outlined text-lg">keyboard_arrow_down</span>
      </button>
      <span className="text-[10px] font-bold uppercase tracking-widest text-muted">{label}</span>
    </div>
  );
}
