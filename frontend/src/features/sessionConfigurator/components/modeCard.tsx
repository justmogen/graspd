import { memo } from 'react';
import type { SessionModeId, AccentColor } from '../types/session';
import { ACCENT_STYLES } from '../types/session';

interface Props {
  id: SessionModeId;
  title: string;
  icon: string;
  description: string;
  tags: string[];
  accentColor: AccentColor;
  isActive: boolean;
  onSelect: (id: SessionModeId) => void;
}

const classNames = (...classes: string[]) => classes.filter(Boolean).join(' ');

export const ModeCard = memo(function ModeCard({
  id,
  title,
  icon,
  description,
  tags,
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
      className={classNames(
        'relative p-6 cursor-pointer transition-all duration-normal border rounded-xl group',
        isActive
          ? 'bg-surface border-primary shadow-glow ring-2 ring-primary/5'
          : 'bg-surface border-border hover:border-border-hover hover:shadow-float hover:-translate-y-1',
      )}
    >
      <div className="absolute top-4 right-4">
        <div
          className={classNames(
            'w-5 h-5 rounded-full border flex items-center justify-center transition-colors',
            isActive ? 'bg-primary border-primary' : 'border-border',
          )}
        >
          {isActive && <div className="w-2 h-2 bg-white rounded-full" />}
        </div>
      </div>

      <div
        className={classNames(
          'w-12 h-12 rounded-md flex items-center justify-center mb-4 border transition-transform group-hover:scale-110',
          accentClass,
        )}
      >
        <span className="material-symbols-outlined text-2xl">{icon}</span>
      </div>

      <h3 className="text-xl font-bold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted leading-relaxed mb-4">{description}</p>

      <div className="flex gap-2">
        {tags.map((tag) => (
          <span
            key={tag}
            className="text-[10px] uppercase font-bold text-faint bg-sunken px-2 py-1 rounded-xs"
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
});
