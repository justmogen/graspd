/**
 * SubscriptionCard — Displays the active plan and a Manage Billing action.
 * Sits in the 4-column slot beside the ProfileCard on medium+ screens.
 */

import { Crown } from 'lucide-react';
import { cn } from '@/lib/cn';

export function SubscriptionCard() {
  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-[24px] p-5 sm:p-6 lg:p-8 md:col-span-4',
        'border border-primary/30 bg-linear-to-br from-primary/20 via-primary/10 to-primary/5',
        'shadow-glow',
      )}
    >
      <div>
        <div className="mb-3 flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Crown size={18} className="text-primary" />
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
            Active Plan
          </span>
        </div>

        <h3 className="text-lg font-bold text-foreground">Pro</h3>
        <p className="mt-0.5 text-sm text-muted">Unlimited AI tutoring &amp; focus sessions.</p>
      </div>

      <button
        type="button"
        className={cn(
          'mt-5 w-full rounded-xl border border-primary py-2.5',
          'text-sm font-bold text-primary transition-colors',
          'hover:bg-primary hover:text-inverse',
        )}
      >
        Manage Billing
      </button>
    </div>
  );
}
