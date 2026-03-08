import { cn } from '@/lib/cn';

interface CompactToggleProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  description: string;
  icon: string;
}

export function CompactToggle({ checked, onChange, label, description, icon }: CompactToggleProps) {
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
        'flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 cursor-pointer',
        'transition-all duration-200 select-none',
        checked
          ? 'bg-primary-muted border-primary/20'
          : 'bg-sunken/50 border-border hover:border-border-hover hover:bg-raised',
      )}
    >
      <div className="flex items-center gap-2.5">
        <div
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
            checked ? 'bg-primary/15 text-primary' : 'bg-raised text-muted',
          )}
        >
          <span className="material-symbols-outlined text-base">{icon}</span>
        </div>
        <div>
          <p
            className={cn(
              'text-sm font-semibold leading-tight',
              checked ? 'text-primary' : 'text-foreground',
            )}
          >
            {label}
          </p>
          <p className="text-[11px] leading-tight text-muted">{description}</p>
        </div>
      </div>

      {/* Toggle pill */}
      <div
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-primary' : 'bg-border',
        )}
      >
        <div
          className={cn(
            'absolute top-1 h-4 w-4 rounded-full bg-white shadow-soft transition-transform duration-200',
            checked ? 'translate-x-5' : 'translate-x-1',
          )}
        />
      </div>
    </div>
  );
}
