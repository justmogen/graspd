//reusabled text field component used in identity step of onboarding sequence. Handles label, optional state, hint, error and leading icon display.

import type { InputHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';

// ─── Types ──────────────────────────────────────────────────────────────────

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  leadingIcon?: ReactNode;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function TextField({
  label,
  optional,
  hint,
  error,
  leadingIcon,
  id,
  className,
  ...props
}: TextFieldProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-1.5">
      {/* Label */}
      <div className="flex items-center gap-2">
        <label htmlFor={inputId} className="text-sm font-semibold text-foreground">
          {label}
        </label>
        {optional && <span className="text-xs font-medium text-faint">(optional)</span>}
      </div>

      {/* Input wrapper */}
      <div className="relative">
        {leadingIcon && (
          <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint">
            {leadingIcon}
          </div>
        )}
        <input
          id={inputId}
          className={cn(
            'h-12 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground',
            'placeholder:text-faint',
            'transition-colors hover:border-border-hover',
            'focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-error focus:border-error focus:ring-error/20',
            leadingIcon && 'pl-10',
            className,
          )}
          {...props}
        />
      </div>

      {/* Hint / error */}
      {error ? (
        <p className="px-1 text-xs text-error">{error}</p>
      ) : hint ? (
        <p className="px-1 text-xs text-faint">{hint}</p>
      ) : null}
    </div>
  );
}
