import { memo, useId } from 'react';

export interface SelectOption {
  label: string;
  value: string | number;
}

interface SelectProps {
  label?: string;
  options: readonly SelectOption[];
  value: string | number;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

function SelectComponent({ label, options, value, onChange, disabled, className }: SelectProps) {
  const id = useId();

  return (
    <div className={className ?? 'space-y-2'}>
      {label && (
        <label htmlFor={id} className="text-[10px] font-bold uppercase tracking-wider text-faint">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="w-full bg-sunken border border-border rounded-lg px-4 py-2.5 text-sm appearance-none focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all cursor-pointer text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {options.map((opt) => (
            <option key={String(opt.value)} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <span className="material-symbols-outlined absolute right-3 top-2.5 text-faint pointer-events-none select-none">
          expand_more
        </span>
      </div>
    </div>
  );
}

export const Select = memo(SelectComponent);

export default Select;
