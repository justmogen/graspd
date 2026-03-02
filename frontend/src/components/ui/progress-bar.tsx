import type { HTMLAttributes } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  ProgressBar                                                              */
/*  Determinate horizontal bar with label, value, and colour variants.       */
/* ────────────────────────────────────────────────────────────────────────── */

export type ProgressBarSize = 'sm' | 'md' | 'lg';
export type ProgressBarColor = 'primary' | 'success' | 'warning' | 'error' | 'info';

interface ProgressBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 0–100 percentage. */
  value: number;
  /** Optional label rendered above the bar. */
  label?: string;
  /** Show the numeric percentage to the right of the label. */
  showValue?: boolean;
  size?: ProgressBarSize;
  color?: ProgressBarColor;
}

const trackHeight: Record<ProgressBarSize, string> = {
  sm: 'h-1',
  md: 'h-1.5',
  lg: 'h-2.5',
};

const fillColor: Record<ProgressBarColor, string> = {
  primary: 'bg-primary',
  success: 'bg-status-success',
  warning: 'bg-status-warning',
  error:   'bg-status-error',
  info:    'bg-status-info',
};

export default function ProgressBar({
  value,
  label,
  showValue = false,
  size = 'md',
  color = 'primary',
  className = '',
  ...rest
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <div className={className} {...rest}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          {label && <span className="font-medium text-text-slate-dark">{label}</span>}
          {showValue && (
            <span className="tabular-nums text-text-slate-muted">{Math.round(clamped)}%</span>
          )}
        </div>
      )}

      <div className={['w-full overflow-hidden rounded-full bg-surface-sunken', trackHeight[size]].join(' ')}>
        <div
          className={[
            'h-full rounded-full transition-all duration-slow ease-out',
            fillColor[color],
          ].join(' ')}
          style={{ width: `${clamped}%` }}
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );
}
