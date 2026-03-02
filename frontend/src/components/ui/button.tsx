import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'outline' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  trailingIcon?: ReactNode;
  loading?: boolean;
}

const base =
  'inline-flex w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50';

const variants: Record<ButtonVariant, string> = {
  primary: 'py-3.5 bg-linear-to-br from-primary to-primary-hover text-white shadow-glow hover:opacity-90',
  outline: 'py-3 border border-border-light bg-white/50 text-text-slate-dark hover:bg-background-main hover:border-text-slate-muted/30',
  ghost:   'py-3 text-text-slate-muted hover:text-text-slate-dark hover:bg-background-main',
};

export default function Button({
  variant = 'primary',
  trailingIcon,
  loading = false,
  children,
  className = '',
  ...rest
}: ButtonProps) {
  return (
    <button
      className={[base, variants[variant], className].join(' ')}
      disabled={loading}
      {...rest}
    >
      {loading ? (
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        <>
          {children}
          {trailingIcon}
        </>
      )}
    </button>
  );
}
