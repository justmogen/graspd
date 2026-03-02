import type { ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  RoadmapNode                                                              */
/*  Single node on a curriculum track — locked / active / completed.         */
/* ────────────────────────────────────────────────────────────────────────── */

export type RoadmapNodeStatus = 'locked' | 'active' | 'completed';

interface RoadmapNodeProps {
  status: RoadmapNodeStatus;
  /** Material Symbols icon name. */
  icon?: string;
  label: string;
  /** Subtitle line (e.g. "3 lessons • 20 min"). */
  meta?: string;
  /** Fired when an unlocked (active or completed) node is clicked. */
  onClick?: () => void;
  /** Extra content shown on active nodes (e.g. a "Start" button). */
  children?: ReactNode;
  className?: string;
}

/* ── Per-status styling ──────────────────────────────────────── */

const statusStyles: Record<RoadmapNodeStatus, { ring: string; bg: string; text: string; icon: string }> = {
  locked: {
    ring: 'ring-border-light',
    bg:   'bg-surface-sunken',
    text: 'text-text-slate-faint',
    icon: 'lock',
  },
  active: {
    ring: 'ring-primary ring-2',
    bg:   'bg-primary/10',
    text: 'text-primary',
    icon: '',
  },
  completed: {
    ring: 'ring-status-success ring-2',
    bg:   'bg-status-success/10',
    text: 'text-status-success',
    icon: 'check_circle',
  },
};

export default function RoadmapNode({
  status,
  icon,
  label,
  meta,
  onClick,
  children,
  className = '',
}: RoadmapNodeProps) {
  const styles = statusStyles[status];
  const resolvedIcon = status === 'locked' ? 'lock' : status === 'completed' ? 'check_circle' : icon;
  const isClickable = status !== 'locked';

  return (
    <div
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={isClickable ? onClick : undefined}
      onKeyDown={isClickable ? (e) => { if (e.key === 'Enter') onClick?.(); } : undefined}
      className={[
        'group flex items-center gap-4 rounded-2xl p-4 transition-all duration-normal',
        isClickable ? 'cursor-pointer hover:bg-surface-sunken' : 'cursor-not-allowed opacity-60',
        className,
      ].join(' ')}
    >
      {/* Icon circle */}
      <div
        className={[
          'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1',
          styles.ring,
          styles.bg,
        ].join(' ')}
      >
        {resolvedIcon && (
          <span className={['material-symbols-outlined text-xl', styles.text].join(' ')}>
            {resolvedIcon}
          </span>
        )}
      </div>

      {/* Label + meta */}
      <div className="min-w-0 flex-1">
        <p
          className={[
            'truncate text-sm font-semibold',
            status === 'locked' ? 'text-text-slate-faint' : 'text-text-slate-dark',
          ].join(' ')}
        >
          {label}
        </p>
        {meta && <p className="mt-0.5 text-xs text-text-slate-muted">{meta}</p>}

        {/* Expandable slot for active nodes */}
        {status === 'active' && children && <div className="mt-2">{children}</div>}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  RoadmapConnector                                                         */
/*  Vertical line drawn between two RoadmapNode components.                  */
/* ────────────────────────────────────────────────────────────────────────── */

interface RoadmapConnectorProps {
  /** Whether the segment below this connector is completed. */
  filled?: boolean;
}

export function RoadmapConnector({ filled = false }: RoadmapConnectorProps) {
  return (
    <div className="ml-[1.625rem] flex h-8 items-stretch">
      <div
        className={[
          'w-0.5 rounded-full transition-colors duration-normal',
          filled ? 'bg-status-success' : 'bg-border-light',
        ].join(' ')}
      />
    </div>
  );
}
