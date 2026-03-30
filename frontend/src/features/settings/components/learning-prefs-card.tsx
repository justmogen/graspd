/**
 * LearningPrefsCard — Toggles for adaptive AI difficulty, daily reminders,
 * and focus mode.
 */

import { Brain } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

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

export function LearningPrefsCard() {
  return (
    <Card className="rounded-[24px] md:col-span-5 bg-surface border-border p-2">
      <CardHeader>
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Brain size={18} />
          </span>
          <CardTitle className="text-lg">Learning Preferences</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 pt-4">
        {ROWS.map((row) => (
          <div key={row.id} className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <label htmlFor={row.id} className="text-sm font-semibold text-foreground cursor-pointer">
                {row.label}
              </label>
              <CardDescription className="mt-0.5 text-xs text-muted">
                {row.description}
              </CardDescription>
            </div>
            <Switch id={row.id} defaultChecked={row.defaultChecked} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
