import { useEffect, useState } from 'react';

import type { ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Toast                                                                    */
/*  Non-blocking notification that auto-dismisses.                           */
/*                                                                           */
/*  This file exports:                                                       */
/*    • <ToastContainer />  — render once at app root                        */
/*    • toast.show(...)     — imperative API                                 */
/* ────────────────────────────────────────────────────────────────────────── */

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

interface ToastItem {
  id: number;
  variant: ToastVariant;
  message: ReactNode;
  duration: number;
}

/* ── Global state (lightweight — no external deps) ───────────── */

type Listener = () => void;
let toasts: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() { listeners.forEach((fn) => fn()); }

function addToast(variant: ToastVariant, message: ReactNode, duration = 4000) {
  toasts = [...toasts, { id: nextId++, variant, message, duration }];
  emit();
}

function removeToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

function useToastsStore() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);
  return toasts;
}

/* ── Public imperative API ───────────────────────────────────── */

export const toast = {
  info:    (msg: ReactNode, ms?: number) => addToast('info', msg, ms),
  success: (msg: ReactNode, ms?: number) => addToast('success', msg, ms),
  warning: (msg: ReactNode, ms?: number) => addToast('warning', msg, ms),
  error:   (msg: ReactNode, ms?: number) => addToast('error', msg, ms),
  show:    addToast,
};

/* ── Variant styling ─────────────────────────────────────────── */

const variantClasses: Record<ToastVariant, string> = {
  info:    'border-status-info/30 bg-status-info/5 text-status-info',
  success: 'border-status-success/30 bg-status-success/5 text-status-success',
  warning: 'border-status-warning/30 bg-status-warning/5 text-status-warning',
  error:   'border-status-error/30 bg-status-error/5 text-status-error',
};

const iconMap: Record<ToastVariant, string> = {
  info:    'info',
  success: 'check_circle',
  warning: 'warning',
  error:   'error',
};

/* ── Single toast ────────────────────────────────────────────── */

function ToastItem({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, item.duration);
    return () => clearTimeout(timer);
  }, [item.duration, onDismiss]);

  return (
    <div
      role="alert"
      className={[
        'flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-soft backdrop-blur-sm',
        'animate-in slide-in-from-top fade-in duration-normal',
        variantClasses[item.variant],
      ].join(' ')}
    >
      <span className="material-symbols-outlined text-lg">{iconMap[item.variant]}</span>
      <span className="flex-1">{item.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="ml-2 rounded-md p-0.5 opacity-60 transition-opacity hover:opacity-100"
        aria-label="Dismiss"
      >
        <span className="material-symbols-outlined text-base">close</span>
      </button>
    </div>
  );
}

/* ── Container (render once at root) ─────────────────────────── */

export function ToastContainer() {
  const items = useToastsStore();

  if (items.length === 0) return null;

  return (
    <div className="fixed right-4 top-4 z-[100] flex w-80 flex-col gap-2">
      {items.map((item) => (
        <ToastItem key={item.id} item={item} onDismiss={() => removeToast(item.id)} />
      ))}
    </div>
  );
}
