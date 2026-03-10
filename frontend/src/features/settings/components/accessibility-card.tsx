/**
 * AccessibilityCard — High Contrast and Dyslexia Font toggles.
 * State is local to this card.
 */

import { useState } from 'react';
import { Accessibility } from 'lucide-react';

import { cn } from '@/lib/cn';
import { SectionCard } from './section-card';
import { Toggle } from './settings-toggle';

const OPTIONS = [
  {
    id: 'high-contrast',
    label: 'High Contrast',
    description: 'Enhanced visibility',
    defaultChecked: false,
  },
  {
    id: 'dyslexia-font',
    label: 'Dyslexia Font',
    description: 'OpenDyslexic typeface',
    defaultChecked: false,
  },
] as const;

type OptionId = (typeof OPTIONS)[number]['id'];

export function AccessibilityCard() {
  const [opts, setOpts] = useState<Record<OptionId, boolean>>(
    () =>
      Object.fromEntries(OPTIONS.map((o) => [o.id, o.defaultChecked])) as Record<OptionId, boolean>,
  );

  const toggle = (id: OptionId, value: boolean) => setOpts((prev) => ({ ...prev, [id]: value }));

  return (
    <SectionCard icon={<Accessibility size={16} />} title="Accessibility">
      <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:grid-cols-2">
        {OPTIONS.map((opt) => (
          <div
            key={opt.id}
            className={cn('flex items-center justify-between gap-3 rounded-xl bg-raised p-4')}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">{opt.label}</p>
              <p className="text-xs text-muted">{opt.description}</p>
            </div>
            <Toggle id={opt.id} checked={opts[opt.id]} onChange={(v) => toggle(opt.id, v)} />
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
