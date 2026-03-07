//accessible radio option component for selecting user preferences (grade, goals, etc)

import { CheckCircle2 } from 'lucide-react';

import { cn } from '@/lib/cn';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface PreferenceSelectorProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
  accentColor: string;
  bgColor: string;
  borderColor: string;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function PreferenceSelector({
  icon,
  title,
  description,
  selected,
  onSelect,
  accentColor,
  bgColor,
  borderColor,
}: PreferenceSelectorProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'group relative w-full rounded-xl border text-left',
        'flex items-start gap-4 p-5',
        'transition-all duration-200 hover:-translate-y-0.5',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
      )}
      style={
        selected
          ? { background: bgColor, borderColor, borderWidth: '2px' }
          : {
              background: 'var(--g-surface)',
              borderColor: 'var(--g-border)',
              borderWidth: '1px',
            }
      }
    >
      {/* Icon bubble */}
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
        style={{ background: bgColor, color: accentColor }}
      >
        {icon}
      </div>

      {/* Text */}
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground">{title}</h3>
          {selected && (
            <CheckCircle2 size={18} className="shrink-0" style={{ color: accentColor }} />
          )}
        </div>
        <p className="text-sm leading-relaxed text-muted">{description}</p>
      </div>
    </button>
  );
}
