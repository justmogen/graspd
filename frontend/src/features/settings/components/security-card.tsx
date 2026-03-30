/**
 * SecurityCard — Export My Data action.
 * The Delete Account flow is handled separately by DangerZone.
 */

import { Download, ShieldCheck } from 'lucide-react';

import { SectionCard } from './section-card';
import { Button } from '@/components/ui/button';

const ACTIONS = [{ id: 'export', icon: Download, label: 'Export My Data' }] as const;

export function SecurityCard() {
  return (
    <SectionCard icon={<ShieldCheck size={16} />} title="Security &amp; Privacy">
      <div className="flex flex-wrap gap-3">
        {ACTIONS.map(({ id, icon: Icon, label }) => (
          <Button
            key={id}
            type="button"
            variant="secondary"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-foreground"
          >
            <Icon size={15} className="text-muted" />
            {label}
          </Button>
        ))}
      </div>
    </SectionCard>
  );
}
