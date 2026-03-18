/**
 * SecurityCard — Export My Data action.
 * The Delete Account flow is handled separately by DangerZone.
 */

import { Download, ShieldCheck } from 'lucide-react';

import { cn } from '@/lib/cn';
import { SectionCard } from './section-card';

const ACTIONS = [{ id: 'export', icon: Download, label: 'Export My Data' }] as const;

export function SecurityCard() {
  return (
    <SectionCard icon={<ShieldCheck size={16} />} title="Security &amp; Privacy">
      <div className="flex flex-wrap gap-3">
        {ACTIONS.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            type="button"
            className={cn(
              'animated-border-btn inline-flex items-center gap-2 px-5 py-2.5',
              'text-sm font-semibold text-foreground',
            )}
          >
            <Icon size={15} className="text-muted" />
            {label}
          </button>
        ))}
      </div>
    </SectionCard>
  );
}
