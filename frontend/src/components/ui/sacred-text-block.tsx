import { BookOpen } from 'lucide-react';

import { cn } from '@/lib/cn';

type SacredTradition = 'bible' | 'ire' | 'hre' | 'religious' | 'general';

interface SacredTextBlockProps {
  content: string;
  tradition?: string | null;
}

function normalizeTradition(value?: string | null): SacredTradition {
  const normalized = (value ?? '').trim().toLowerCase();
  if (normalized === 'bible' || normalized === 'cre') return 'bible';
  if (normalized === 'ire' || normalized === 'islamic') return 'ire';
  if (normalized === 'hre' || normalized === 'hindu') return 'hre';
  if (normalized === 'religious' || normalized === 'scripture') return 'religious';
  return 'general';
}

function getTraditionLabel(tradition: SacredTradition): string {
  if (tradition === 'bible') return 'Bible Verse';
  if (tradition === 'ire') return 'IRE Text';
  if (tradition === 'hre') return 'HRE Text';
  if (tradition === 'religious') return 'Sacred Text';
  return 'Important Text';
}

export function SacredTextBlock({ content, tradition }: SacredTextBlockProps) {
  const traditionType = normalizeTradition(tradition);
  const traditionLabel = getTraditionLabel(traditionType);

  return (
    <section
      className={cn(
        'my-4 rounded-2xl border p-4 sm:p-5',
        traditionType === 'bible' && 'border-primary/25 bg-primary/6',
        traditionType === 'ire' && 'border-info/30 bg-info/8',
        traditionType === 'hre' && 'border-accent-blue/35 bg-accent-blue-muted/40',
        traditionType === 'religious' && 'border-success/30 bg-success/8',
        traditionType === 'general' && 'border-border bg-surface/75',
      )}
      aria-label={traditionLabel}
    >
      <div className="mb-2.5 flex items-center gap-2">
        <BookOpen className="h-4 w-4 text-muted" />
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          {traditionLabel}
        </span>
      </div>

      <blockquote className="border-l-2 border-border/70 pl-3 sm:pl-4">
        <p className="whitespace-pre-wrap text-[15px] leading-[1.9] italic text-foreground/95 sm:text-[16px]">
          {content.trim()}
        </p>
      </blockquote>
    </section>
  );
}
