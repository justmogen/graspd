import { memo } from 'react';
import { cn } from '@/lib/cn';
import type { SessionModeId, AccentColor } from '../types/session';
import { ACCENT_STYLES } from '../types/session';

interface Props {
  id: SessionModeId;
  title: string;
  icon: string;
  description: string;
  accentColor: AccentColor;
  isActive: boolean;
  onSelect: (id: SessionModeId) => void;
}

export const ModeCard = memo(function ModeCard({
  id,
  title,
  icon,
  description,
  accentColor,
  isActive,
  onSelect,
}: Props) {
  const accentClass = ACCENT_STYLES[accentColor];

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isActive ? 'true' : 'false'}
      onClick={() => onSelect(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onSelect(id);
      }}
      className={cn(
        'relative flex h-full flex-col cursor-pointer transition-all duration-normal rounded-2xl group',
        'p-4 sm:p-5 lg:p-7 min-h-37.5 sm:min-h-45 lg:min-h-60 xl:min-h-64',
        isActive
          ? 'bg-surface border-2 border-primary shadow-glow ring-1 ring-primary/10'
          : 'bg-surface border border-border hover:border-border-hover hover:shadow-float hover:-translate-y-1',
      )}
    >
      {/* Selection indicator */}
      <div className="absolute right-4 top-4">
        <div
          className={cn(
            'flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors',
            isActive ? 'border-primary bg-primary' : 'border-border bg-transparent',
          )}
        >
          {isActive && <div className="h-2 w-2 rounded-full bg-white" />}
        </div>
      </div>

      {/* Icon area */}
      <div
        className={cn(
          'flex h-10 w-10 sm:h-12 sm:w-12 lg:h-14 lg:w-14 items-center justify-center rounded-xl border mb-3 sm:mb-4 lg:mb-5 transition-transform duration-200 group-hover:scale-105',
          accentClass,
        )}
      >
        <span className="material-symbols-outlined text-xl sm:text-2xl lg:text-[26px]">{icon}</span>
      </div>

      {/* Text content */}
      <h3 className="text-sm sm:text-base font-bold text-foreground leading-snug mb-1">{title}</h3>
      <p className="flex-1 text-xs sm:text-sm leading-relaxed text-muted">{description}</p>

      {/* Active label — always reserves space */}
      <div className="mt-4 h-5">
        {isActive && (
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
              Selected
            </span>
          </div>
        )}
      </div>
    </div>
  );
});
