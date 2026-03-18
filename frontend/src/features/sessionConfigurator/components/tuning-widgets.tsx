/**
 * Reusable micro-widgets for the fine-tuning panel.
 * Kept in a separate file so tuningPanel.tsx stays under 200 lines.
 */

import { cn } from '@/lib/cn';

const DENSITY_OPTIONS: { value: number; label: string; weight: number }[] = [
  { value: 10, label: '10', weight: 1 },
  { value: 20, label: '20', weight: 2 },
  { value: 30, label: '30', weight: 3 },
  { value: 40, label: '40', weight: 4 },
  { value: 50, label: '50', weight: 5 },
];

// ─── Difficulty Bars ──────────────────────────────────────────────────────────

interface DifficultyBarsProps {
  level: number;
  barColor: string;
  isActive: boolean;
}

export function DifficultyBars({ level, barColor, isActive }: DifficultyBarsProps) {
  return (
    <div className="flex items-end gap-0.75 h-3.5">
      {[1, 2, 3].map((bar) => (
        <div
          key={bar}
          className={cn(
            'w-0.75 rounded-full transition-colors',
            bar === 1 ? 'h-1.5' : bar === 2 ? 'h-2.5' : 'h-3.5',
            bar <= level && isActive ? barColor : 'bg-current opacity-25',
          )}
        />
      ))}
    </div>
  );
}

// ─── Toggle Switch ────────────────────────────────────────────────────────────

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  description: string;
  icon: string;
}

export function ToggleSwitch({ checked, onChange, label, description, icon }: ToggleSwitchProps) {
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
        'flex items-center justify-between gap-3 rounded-xl border px-3 py-3 cursor-pointer',
        'transition-all duration-200 select-none',
        checked
          ? 'bg-primary-muted border-primary/20'
          : 'bg-sunken/50 border-border hover:border-border-hover hover:bg-raised',
      )}
    >
      <div className="flex items-center gap-2">
        <div
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-lg transition-colors shrink-0',
            checked ? 'bg-primary/15 text-primary' : 'bg-raised text-muted',
          )}
        >
          <span className="material-symbols-outlined text-sm">{icon}</span>
        </div>
        <div className="min-w-0">
          <p
            className={cn(
              'text-xs font-bold leading-tight truncate',
              checked ? 'text-primary' : 'text-foreground',
            )}
          >
            {label}
          </p>
          <p className="text-[10px] leading-tight text-muted truncate">{description}</p>
        </div>
      </div>

      {/* Pill */}
      <div
        className={cn(
          'relative w-9 h-5 rounded-full shrink-0 transition-colors duration-200',
          checked ? 'bg-primary' : 'bg-border',
        )}
      >
        <div
          className={cn(
            'absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-soft transition-transform duration-200',
            checked ? 'translate-x-4' : 'translate-x-0.5',
          )}
        />
      </div>
    </div>
  );
}

// ─── Density Selector ─────────────────────────────────────────────────────────

export function DensitySelector({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex gap-1.5">
      {DENSITY_OPTIONS.map((opt) => {
        const isActive = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            title={`${opt.value} questions`}
            className={cn(
              'flex flex-1 flex-col items-center gap-1.5 rounded-lg border py-2.5 transition-all duration-150',
              isActive
                ? 'bg-primary border-primary text-inverse shadow-glow'
                : 'bg-sunken border-border text-muted hover:border-border-hover hover:bg-raised',
            )}
          >
            <div className="flex items-end gap-px h-3">
              {Array.from({ length: opt.weight }).map((_, i) => (
                <div
                  key={i}
                  className={cn('w-1 rounded-sm', isActive ? 'bg-white/80' : 'bg-muted/40')}
                  style={{ height: `${40 + i * 15}%` }}
                />
              ))}
            </div>
            <span className="text-[10px] font-bold">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
