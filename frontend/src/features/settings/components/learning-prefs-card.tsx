/**
 * LearningPrefsCard — Toggles for adaptive AI difficulty, daily reminders,
 * and focus mode. State is local to this card.
 */

import { useState } from 'react';
import { Brain } from 'lucide-react';

import { SectionCard } from './section-card';
import { SettingRow } from './settings-toggle';

const ROWS = [
  {
    id: 'adaptive-difficulty',
    label: 'Adaptive AI Difficulty',
    description: 'Auto-adjusts based on your performance',
    defaultChecked: true,
  },
  {
    id: 'daily-reminders',
    label: 'Daily Reminders',
    description: 'Push notifications for study goals',
    defaultChecked: true,
  },
  {
    id: 'focus-mode',
    label: 'Focus Mode',
    description: 'Minimise distractions during lessons',
    defaultChecked: false,
  },
] as const;

type RowId = (typeof ROWS)[number]['id'];

export function LearningPrefsCard() {
  const [prefs, setPrefs] = useState<Record<RowId, boolean>>(
    () => Object.fromEntries(ROWS.map((r) => [r.id, r.defaultChecked])) as Record<RowId, boolean>,
  );

  const toggle = (id: RowId, value: boolean) => setPrefs((prev) => ({ ...prev, [id]: value }));

  return (
    <SectionCard icon={<Brain size={16} />} title="Learning Preferences" className="md:col-span-5">
      <div className="space-y-5">
        {ROWS.map((row) => (
          <SettingRow
            key={row.id}
            id={row.id}
            label={row.label}
            description={row.description}
            checked={prefs[row.id]}
            onChange={(v) => toggle(row.id, v)}
          />
        ))}
      </div>
    </SectionCard>
  );
}
