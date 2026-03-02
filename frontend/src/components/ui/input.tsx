import { forwardRef, useState } from 'react';

import type { InputHTMLAttributes, ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  TextInput                                                                */
/* ────────────────────────────────────────────────────────────────────────── */

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Label text. Omit or pass empty string to suppress the label element. */
  label?: string;
  /** Optional leading icon node (e.g. a Material Symbol span). */
  icon?: ReactNode;
  /** Field-level validation error shown below the input. */
  error?: string;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  ({ label, icon, error, id, className = '', ...rest }, ref) => (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="ml-1 block text-xs font-semibold uppercase tracking-wider text-text-slate-dark"
        >
          {label}
        </label>
      )}

      <div className="group relative">
        {icon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-text-slate-muted transition-colors group-focus-within:text-primary">
            {icon}
          </div>
        )}

        <input
          ref={ref}
          id={id}
          className={[
            'block w-full rounded-xl border border-border-light bg-background-main text-sm text-text-slate-dark',
            'placeholder:text-text-slate-muted/50',
            'focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary',
            'transition-all',
            icon ? 'py-3 pl-11 pr-4' : 'py-3 px-4',
            error ? 'border-accent-coral focus:border-accent-coral focus:ring-accent-coral' : '',
            className,
          ].join(' ')}
          {...rest}
        />
      </div>

      {error && <p className="ml-1 text-xs text-accent-coral">{error}</p>}
    </div>
  ),
);

TextInput.displayName = 'TextInput';

/* ────────────────────────────────────────────────────────────────────────── */
/*  PasswordInput                                                            */
/* ────────────────────────────────────────────────────────────────────────── */

type StrengthLevel = 0 | 1 | 2 | 3 | 4;

export interface PasswordInputProps extends Omit<TextInputProps, 'type'> {
  strengthLevel?: StrengthLevel;
  strengthLabel?: string;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ strengthLevel, strengthLabel, ...rest }, ref) => {
    const [visible, setVisible] = useState(false);

    return (
      <div className="space-y-1.5">
        <div className="relative">
          {/* Delegate all rendering to TextInput; add right-padding for toggle button */}
          <TextInput
            ref={ref}
            type={visible ? 'text' : 'password'}
            className="pr-11"
            {...rest}
          />

          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute bottom-3 right-3 text-text-slate-muted hover:text-primary transition-colors"
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            <span className="material-symbols-outlined text-[20px]">
              {visible ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        </div>

        {/* Strength meter — only rendered when a level is provided */}
        {typeof strengthLevel === 'number' && (
          <div className="pt-1">
            <div className="mb-1.5 flex h-1.5 gap-1.5">
              {([0, 1, 2, 3] as const).map((i) => (
                <div
                  key={i}
                  className={[
                    'flex-1 rounded-full transition-colors',
                    i < strengthLevel ? 'bg-accent-green' : 'bg-border-light',
                  ].join(' ')}
                />
              ))}
            </div>
            {strengthLabel && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-text-slate-muted">Strength</span>
                <span className="font-bold text-accent-green">{strengthLabel}</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
);

PasswordInput.displayName = 'PasswordInput';
