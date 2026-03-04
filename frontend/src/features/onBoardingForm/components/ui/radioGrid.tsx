//grid of radio buttons with icons.Used for grade selection in onboarding form

interface RadioGridProps<T extends string> {
  name: string;
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}

export function RadioGrid<T extends string>({
  name,
  label,
  options,
  value,
  onChange,
}: RadioGridProps<T>) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-[11px] font-bold text-faint uppercase tracking-widest ml-1">
        {label}
      </legend>
      <div className="grid grid-cols-4 xs:grid-cols-5 sm:grid-cols-6 lg:grid-cols-10 gap-2">
        {options.map((opt) => (
          <label key={opt} className="cursor-pointer group">
            <input
              type="radio"
              name={name}
              className="hidden peer"
              checked={value === opt}
              onChange={() => onChange(opt)}
            />
            <div
              className="flex justify-center items-center py-2.5 rounded-md border border-border bg-surface text-muted font-bold text-[10px] sm:text-xs transition-all
                         peer-checked:bg-primary peer-checked:text-inverse peer-checked:border-primary peer-checked:shadow-glow
                         hover:border-primary/50 text-center"
            >
              {opt}
            </div>
          </label>
        ))}
      </div>
    </fieldset>
  );
}