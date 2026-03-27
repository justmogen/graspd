import { memo } from 'react';

// Maps semantic color names to design-system token classes.
const COLOR_MAP = {
  primary: 'text-primary bg-primary-muted',
  info: 'text-info bg-info/10',
  success: 'text-success bg-success/10',
  error: 'text-error bg-error/10',
} as const;

export type StatCardColor = keyof typeof COLOR_MAP;

interface StatCardProps {
  title: string;
  value: string;
  /** Displayed in accent-green, e.g. "+12.5%" */
  trend?: string;
  /** Secondary label below the value, e.g. "3 Pending" */
  subValue?: string;
  /** Material Symbol icon name */
  icon: string;
  color: StatCardColor;
}

function StatCardComponent({ title, value, trend, subValue, icon, color }: StatCardProps) {
  return (
    <div className="bg-surface p-5 rounded-xl border border-border group hover:border-primary/50 transition-all shadow-soft">
      <div className="flex justify-between items-start mb-4">
        <div
          className={`p-2 rounded-lg ${COLOR_MAP[color]} group-hover:scale-110 transition-transform`}
        >
          <span className="material-symbols-outlined">{icon}</span>
        </div>
        {trend && <span className="text-xs font-semibold text-success">{trend}</span>}
        {subValue && <span className="text-xs font-medium text-muted">{subValue}</span>}
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted mt-1 uppercase tracking-wider font-medium">{title}</p>
    </div>
  );
}

export const StatCard = memo(StatCardComponent);
