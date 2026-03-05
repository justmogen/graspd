import { useState } from 'react';

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

/* ─── Types ────────────────────────────────────────────────────── */

type BtnState = 'idle' | 'loading' | 'success' | 'error';

export type StatefulButtonVariant = 'primary' | 'ghost' | 'link';

export interface StatefulButtonProps {
  /** Must return a Promise. Loading state is active while it's pending. */
  onClick: () => Promise<void>;
  children: React.ReactNode;
  /**
   * - `primary` (default) — filled indigo, full-width, h-12
   * - `ghost`   — outlined ghost, full-width, h-12
   * - `link`    — inline text-only, no background/border
   */
  variant?: StatefulButtonVariant;
  /** Extra Tailwind classes appended after variant base classes */
  className?: string;
  /** Text shown in the success state. Defaults to "Done!" */
  successLabel?: string;
  /** Text shown in the loading state. Defaults to "Sending…" */
  loadingLabel?: string;
  disabled?: boolean;
}

/* ─── Animated content variants ────────────────────────────────── */

const variants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

const successVariants = {
  initial: { opacity: 0, scale: 0.82 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.9 },
};

/* ─── Variant base classes ──────────────────────────────────────── */

const variantBase: Record<StatefulButtonVariant, string> = {
  primary: 'animated-border-btn-primary w-full h-12 text-sm font-semibold',
  ghost: 'animated-border-btn w-full h-12 text-sm font-medium',
  link: 'text-sm font-medium text-primary bg-transparent border-none p-0 cursor-pointer transition-opacity hover:opacity-75',
};

export function StatefulButton({
  onClick,
  children,
  variant = 'primary',
  className = '',
  successLabel = 'Code sent!',
  loadingLabel = 'Sending…',
  disabled = false,
}: StatefulButtonProps) {
  const [state, setState] = useState<BtnState>('idle');

  const handleClick = async () => {
    if (state !== 'idle' || disabled) return;
    setState('loading');
    try {
      await onClick();
      setState('success');
      // Reset after showing success for 2.8s
      setTimeout(() => setState('idle'), 2800);
    } catch {
      setState('error');
      setTimeout(() => setState('idle'), 2000);
    }
  };

  const isDisabled = state !== 'idle' || disabled;

  return (
    <button
      onClick={() => {
        void handleClick();
      }}
      disabled={isDisabled}
      type="button"
      className={`${variantBase[variant]} ${className}`}
      style={{ position: 'relative' }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {state === 'idle' && (
          <motion.span
            key="idle"
            className="flex items-center justify-center gap-2"
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.16 }}
          >
            {children}
          </motion.span>
        )}

        {state === 'loading' && (
          <motion.span
            key="loading"
            className="flex items-center justify-center gap-2"
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.16 }}
          >
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 0.75, ease: 'linear' }}
              style={{ display: 'flex' }}
            >
              <Loader2 size={16} />
            </motion.span>
            {loadingLabel}
          </motion.span>
        )}

        {state === 'success' && (
          <motion.span
            key="success"
            className="flex items-center justify-center gap-2"
            variants={successVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.22, ease: [0.34, 1.56, 0.64, 1] }}
          >
            <CheckCircle2 size={16} />
            {successLabel}
          </motion.span>
        )}

        {state === 'error' && (
          <motion.span
            key="error"
            className="flex items-center justify-center gap-2"
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.16 }}
          >
            <AlertCircle size={16} />
            Try again
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
