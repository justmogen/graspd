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
        'relative p-4 sm:p-6 cursor-pointer transition-all duration-normal border rounded-xl group',
        isActive
          ? 'bg-surface border-primary shadow-glow ring-2 ring-primary/5'
          : 'bg-surface border-border hover:border-border-hover hover:shadow-float hover:-translate-y-1',
      )}
    >
      {/* Selection indicator */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4">
        <div
          className={cn(
            'w-4 h-4 sm:w-5 sm:h-5 rounded-full border flex items-center justify-center transition-colors',
            isActive ? 'bg-primary border-primary' : 'border-border',
          )}
        >
          {isActive && <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full" />}
        </div>
      </div>

      {/* Icon */}
      <div
        className={cn(
          'w-9 h-9 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center mb-3 sm:mb-4 border transition-transform group-hover:scale-110',
          accentClass,
        )}
      >
        <span className="material-symbols-outlined text-lg sm:text-2xl">{icon}</span>
      </div>

      <h3 className="text-sm sm:text-xl font-bold text-foreground mb-1 sm:mb-2 leading-snug">
        {title}
      </h3>
      <p className="text-[11px] sm:text-sm text-muted leading-relaxed mb-3 sm:mb-4 line-clamp-2">
        {description}
      </p>
    </div>
  );
});
