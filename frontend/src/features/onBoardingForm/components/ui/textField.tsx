//labelled text input with an icon on the left. used for full name input in onboarding form

interface TextFieldProps {
  id: string;
  label: string;
  icon: string;
  value: string;
  placeholder?: string;
  autoComplete?: "on" | "off" | "name" | "email" | "url" | "username" | "given-name" | "family-name";
  onChange: (v: string) => void;
}

export function TextField({
  id,
  label,
  icon,
  value,
  placeholder,
  autoComplete,
  onChange,
}: TextFieldProps) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="text-[11px] font-bold text-faint uppercase tracking-widest ml-1"
      >
        {label}
      </label>
      <div className="relative group">
        <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-faint group-focus-within:text-primary transition-colors">
          {icon}
        </span>
        <input
          id={id}
          type="text"
          placeholder={placeholder}
          value={value}
          {...(autoComplete && { autoComplete })}
          className="w-full pl-12 pr-4 py-3.5 bg-surface border-border border rounded-md focus:ring-4 focus:ring-primary-muted focus:border-primary outline-none text-foreground transition-all placeholder:text-faint/50"
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}