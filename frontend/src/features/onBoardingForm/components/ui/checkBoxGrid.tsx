//grid of checkboxes with icons.Used for subject selection in onboarding form

export interface CheckboxOption {
  id: string;
  label: string;
  icon: string;
}

interface CheckboxGridProps {
  label: string;
  options: readonly CheckboxOption[];
  selected: string[];
  onToggle: (id: string) => void;
}

export function CheckboxGrid({ label, options, selected, onToggle }: CheckboxGridProps) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-[11px] font-bold text-faint uppercase tracking-widest ml-1">
        {label}
      </legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((sub) => {
          const isChecked = selected.includes(sub.id);
          return (
            <label key={sub.id} className="relative cursor-pointer group">
              <input
                type="checkbox"
                className="hidden peer"
                checked={isChecked}
                onChange={() => onToggle(sub.id)}
              />
              <div
                className="flex items-center gap-3 py-3 px-4 rounded-md border border-border bg-surface/40
                           hover:bg-surface/80 hover:border-primary/30 transition-all duration-200
                           peer-checked:border-primary peer-checked:ring-1 peer-checked:ring-primary
                           peer-checked:bg-primary-muted peer-checked:text-primary"
              >
                <span className="material-symbols-outlined text-lg opacity-70 group-hover:opacity-100 shrink-0">
                  {sub.icon}
                </span>
                <span className="text-sm font-semibold truncate pr-2">
                  {sub.label}
                </span>
                <div
                  className={`ml-auto transition-all duration-200 ${
                    isChecked ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm font-bold">check</span>
                </div>
              </div>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}