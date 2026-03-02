/* ────────────────────────────────────────────────────────────────────────── */
/*  ProgressRing                                                             */
/*  Circular SVG progress indicator (XP, completion %, etc.)                 */
/* ────────────────────────────────────────────────────────────────────────── */

import type { ReactNode } from 'react';

export type ProgressRingSize = 'sm' | 'md' | 'lg';

interface ProgressRingProps {
  /** 0–100 percentage. */
  value: number;
  size?: ProgressRingSize;
  /** SVG stroke colour — any Tailwind colour class applied via `stroke` utility. */
  strokeColor?: string;
  /** Track (background ring) colour. */
  trackColor?: string;
  /** Content rendered in the centre of the ring. */
  children?: ReactNode;
  className?: string;
}

const dimensions: Record<ProgressRingSize, { px: number; stroke: number }> = {
  sm: { px: 40, stroke: 3 },
  md: { px: 64, stroke: 4 },
  lg: { px: 96, stroke: 5 },
};

export default function ProgressRing({
  value,
  size = 'md',
  strokeColor = 'stroke-primary',
  trackColor = 'stroke-surface-sunken',
  children,
  className = '',
}: ProgressRingProps) {
  const { px, stroke } = dimensions[size];
  const radius = (px - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={['relative inline-flex items-center justify-center', className].join(' ')}
      style={{ width: px, height: px }}
    >
      <svg
        width={px}
        height={px}
        viewBox={`0 0 ${px} ${px}`}
        className="-rotate-90"
        aria-hidden
      >
        {/* Track */}
        <circle
          cx={px / 2}
          cy={px / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className={trackColor}
        />
        {/* Fill */}
        <circle
          cx={px / 2}
          cy={px / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className={['transition-[stroke-dashoffset] duration-slow ease-out', strokeColor].join(' ')}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>

      {/* Centre label */}
      {children && (
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
}
