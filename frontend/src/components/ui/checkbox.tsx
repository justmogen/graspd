import type { InputHTMLAttributes, ReactNode } from 'react';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
}

export default function Checkbox({ label, id, className = '', ...rest }: CheckboxProps) {
  return (
    <div className="flex items-start gap-3">
      <input
        type="checkbox"
        id={id}
        className={[
          'mt-0.5 h-4 w-4 cursor-pointer rounded border-border-light bg-background-main text-primary transition-colors focus:ring-primary/20',
          className,
        ].join(' ')}
        {...rest}
      />
      <label htmlFor={id} className="select-none text-xs leading-5 text-text-slate-muted">
        {label}
      </label>
    </div>
  );
}
