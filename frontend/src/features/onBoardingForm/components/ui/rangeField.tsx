//slider controlled component with label and value display.Used for study goal input in onboarding form

interface RangeFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (n: number) => void;
  unit?: string;
}

export function RangeField({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  unit,
}: RangeFieldProps) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end">
        <label
          htmlFor={id}
          className="text-[11px] font-bold text-faint uppercase tracking-widest ml-1"
        >
          {label}
        </label>
        {unit && (
          <span className="text-primary font-bold text-sm bg-primary-muted px-3 py-1 rounded-sm">
            {value}{unit}
          </span>
        )}
      </div>
      <div className="px-1">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          className="w-full h-1.5 bg-sunken rounded-pill appearance-none cursor-pointer accent-primary"
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
        />
        <div className="flex justify-between mt-2 px-1">
          <span className="text-[10px] font-bold text-faint">{min}m</span>
          <span className="text-[10px] font-bold text-faint">{Math.round((min + max) / 2)}m</span>
          <span className="text-[10px] font-bold text-faint">{max}m</span>
        </div>
      </div>
    </div>
  );
}